"""Bot de Telegram.

- Envío: cola + hilo propio, así un Telegram lento nunca frena la ingesta ni la API.
- Recepción: long polling (`getUpdates`), no necesita URL pública: funciona detrás de Tailscale.
- Vinculación: la app genera un código de un solo uso; el usuario abre t.me/<bot>?start=<código>.
"""

import logging
import queue
import secrets
import ssl
import threading
import time
from collections.abc import Callable
from datetime import datetime, timedelta

import httpx
import truststore

from app.config import get_settings
from app.db import utcnow

log = logging.getLogger("canopy.telegram")

LINK_CODE_TTL = timedelta(minutes=15)

# Usa los certificados del sistema operativo (almacén de Windows, /etc/ssl en Linux) en vez de los de
# certifi: así funciona también si un antivirus inspecciona HTTPS (p. ej. Avast), sin desactivar la verificación.
TLS = truststore.SSLContext(ssl.PROTOCOL_TLS_CLIENT)


class TelegramBot:
    def __init__(self) -> None:
        self.username: str | None = None
        self._outbox: queue.Queue[tuple[str, str] | None] = queue.Queue()
        self._link_codes: dict[str, tuple[int, datetime]] = {}
        self._stop = threading.Event()
        self._threads: list[threading.Thread] = []
        # Lo asigna app.alerts: (chat_id, texto) -> respuesta o None
        self.on_command: Callable[[str, str], str | None] | None = None

    @property
    def enabled(self) -> bool:
        return bool(get_settings().telegram_bot_token)

    def _url(self, method: str) -> str:
        return f"https://api.telegram.org/bot{get_settings().telegram_bot_token}/{method}"

    @staticmethod
    def _redact(error: object) -> str:
        """Texto de un error sin el token (los errores de httpx pueden incluir la URL)."""
        token = get_settings().telegram_bot_token or ""
        return str(error).replace(token, "***") if token else str(error)

    # --- ciclo de vida ---
    def start(self) -> None:
        if not self.enabled:
            log.info("TELEGRAM_BOT_TOKEN no definido: notificaciones solo en el dashboard")
            return
        self._stop.clear()
        for target in (self._send_loop, self._poll_loop):
            thread = threading.Thread(target=target, name=f"telegram-{target.__name__}", daemon=True)
            thread.start()
            self._threads.append(thread)

    def stop(self) -> None:
        self._stop.set()
        self._outbox.put(None)
        self._threads.clear()

    # --- envío ---
    def send(self, chat_id: str, text: str) -> None:
        """Encola un mensaje (HTML de Telegram). No bloquea."""
        if self.enabled and chat_id:
            self._outbox.put((chat_id, text))

    def _send_loop(self) -> None:
        with httpx.Client(timeout=15, verify=TLS) as client:
            while not self._stop.is_set():
                item = self._outbox.get()
                if item is None:
                    return
                chat_id, text = item
                for attempt in range(5):
                    try:
                        res = client.post(
                            self._url("sendMessage"),
                            json={
                                "chat_id": chat_id,
                                "text": text,
                                "parse_mode": "HTML",
                                "disable_web_page_preview": True,
                            },
                        )
                        if res.status_code == 429:  # límite de Telegram
                            time.sleep(res.json().get("parameters", {}).get("retry_after", 5))
                            continue
                        if res.is_error:
                            log.warning("Telegram rechazó el mensaje: %s", res.text[:200])
                        break
                    except httpx.HTTPError as exc:
                        log.warning("Error enviando a Telegram (intento %s): %s", attempt + 1, self._redact(exc))
                        time.sleep(2**attempt)

    # --- vinculación ---
    def create_link_code(self, user_id: int) -> str:
        now = utcnow()
        # Limpia códigos vencidos
        self._link_codes = {c: v for c, v in self._link_codes.items() if v[1] > now}
        code = secrets.token_urlsafe(9)
        self._link_codes[code] = (user_id, now + LINK_CODE_TTL)
        return code

    def consume_link_code(self, code: str) -> int | None:
        entry = self._link_codes.pop(code, None)
        if entry is None or entry[1] < utcnow():
            return None
        return entry[0]

    def link_url(self, code: str) -> str | None:
        return f"https://t.me/{self.username}?start={code}" if self.username else None

    # --- recepción ---
    def _poll_loop(self) -> None:
        offset = 0
        with httpx.Client(timeout=40, verify=TLS) as client:
            while not self._stop.is_set():
                try:
                    if self.username is None:
                        me = client.get(self._url("getMe")).json()
                        self.username = me["result"]["username"]
                        log.info("Bot de Telegram listo: @%s", self.username)
                    res = client.get(
                        self._url("getUpdates"),
                        params={"offset": offset, "timeout": 25, "allowed_updates": '["message"]'},
                    ).json()
                    for update in res.get("result", []):
                        offset = update["update_id"] + 1
                        message = update.get("message") or {}
                        text = (message.get("text") or "").strip()
                        chat_id = str(message.get("chat", {}).get("id", ""))
                        if text and chat_id and self.on_command:
                            reply = self.on_command(chat_id, text)
                            if reply:
                                self.send(chat_id, reply)
                except (httpx.HTTPError, KeyError, ValueError) as exc:
                    log.warning("Telegram getUpdates falló: %s", self._redact(exc))
                    self._stop.wait(10)
                except Exception:
                    log.exception("Error procesando mensaje de Telegram")
                    self._stop.wait(5)


bot = TelegramBot()
