"""Canal en vivo: reparte eventos a los navegadores conectados por WebSocket, por usuario."""

import asyncio
import logging
from collections import defaultdict
from typing import Any

from fastapi import WebSocket

log = logging.getLogger("canopy.live")


class LiveHub:
    def __init__(self) -> None:
        self._sockets: dict[int, set[WebSocket]] = defaultdict(set)
        self.loop: asyncio.AbstractEventLoop | None = None

    def connect(self, user_id: int, ws: WebSocket) -> None:
        self._sockets[user_id].add(ws)

    def disconnect(self, user_id: int, ws: WebSocket) -> None:
        self._sockets[user_id].discard(ws)

    async def send(self, user_id: int, message: dict[str, Any]) -> None:
        for ws in list(self._sockets.get(user_id, ())):
            try:
                await ws.send_json(message)
            except Exception:  # conexión cerrada a medias
                self.disconnect(user_id, ws)

    def send_threadsafe(self, user_id: int, message: dict[str, Any]) -> None:
        """Para llamar desde el hilo de MQTT."""
        if self.loop is not None and self._sockets.get(user_id):
            asyncio.run_coroutine_threadsafe(self.send(user_id, message), self.loop)


hub = LiveHub()
