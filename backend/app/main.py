import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI
from sqlalchemy import select

from app.alerts import handle_command
from app.config import get_settings
from app.db import SessionLocal
from app.models import User
from app.jobs import jobs
from app.live import hub
from app.mqtt import bridge
from app.routers import alerts, auth, devices, environment, notes, plants, reservoir, spaces
from app.security import hash_password
from app.telegram import bot

logging.basicConfig(level=logging.INFO, format="%(levelname)s [%(name)s] %(message)s")
# httpx registra cada URL, y las de Telegram llevan el token del bot: nunca deben ir al log
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("httpcore").setLevel(logging.WARNING)
log = logging.getLogger("canopy")


# Valores de ejemplo publicados en el repo (.env.example, README, launch.json): nunca valen
EXAMPLE_SECRETS = {"cambia-esto", "cambia-esto-en-produccion", "cambia-esta-clave", "canopy-dev"}
MIN_SECRET_KEY_BYTES = 32
MIN_ADMIN_PASSWORD_LEN = 12


def check_secret_key(key: str) -> None:
    """Se niega a arrancar con una SECRET_KEY vacía, de ejemplo o corta: con ella cualquiera forja un JWT."""
    if key.strip() in EXAMPLE_SECRETS or len(key.encode()) < MIN_SECRET_KEY_BYTES:
        raise RuntimeError(
            f"SECRET_KEY vacía, de ejemplo o de menos de {MIN_SECRET_KEY_BYTES} bytes. Genera una con: "
            'python -c "import secrets; print(secrets.token_urlsafe(48))"'
        )


def bootstrap_admin() -> None:
    """Crea el usuario inicial desde ADMIN_EMAIL / ADMIN_PASSWORD si aún no hay usuarios."""
    settings = get_settings()
    if not (settings.admin_email and settings.admin_password):
        return
    with SessionLocal() as db:
        if db.scalar(select(User.id).limit(1)) is not None:
            return
        if settings.admin_password in EXAMPLE_SECRETS or len(settings.admin_password) < MIN_ADMIN_PASSWORD_LEN:
            raise RuntimeError(
                f"ADMIN_PASSWORD de ejemplo o de menos de {MIN_ADMIN_PASSWORD_LEN} caracteres: "
                "elige otra para crear el usuario inicial."
            )
        db.add(
            User(
                email=settings.admin_email.lower(),
                password_hash=hash_password(settings.admin_password),
            )
        )
        db.commit()
        log.info("Usuario inicial creado: %s", settings.admin_email)


def telegram_command(chat_id: str, text: str) -> str | None:
    with SessionLocal() as db:
        return handle_command(db, chat_id, text)


@asynccontextmanager
async def lifespan(app: FastAPI):
    check_secret_key(get_settings().secret_key)
    get_settings().upload_dir.mkdir(parents=True, exist_ok=True)
    bootstrap_admin()
    hub.loop = asyncio.get_running_loop()
    bridge.start()
    bot.on_command = telegram_command
    bot.start()
    jobs.start()
    yield
    jobs.stop()
    bot.stop()
    bridge.stop()


# Esquema y docs bajo /api porque Caddy solo reenvía /api/* al backend.
# operationId = nombre de la función, para que los clientes generados (Swift, TS) sean legibles.
app = FastAPI(
    title="Canopy API",
    version="0.1.0",
    lifespan=lifespan,
    openapi_url="/api/openapi.json",
    docs_url="/api/docs",
    redoc_url=None,
    generate_unique_id_function=lambda route: route.name,
)

api = APIRouter(prefix="/api")
api.include_router(auth.router)
api.include_router(spaces.router)
api.include_router(plants.router)
api.include_router(notes.router)
api.include_router(reservoir.router)
api.include_router(devices.router)
api.include_router(environment.router)
api.include_router(alerts.router)


@api.get("/health", tags=["sistema"])
def health():
    return {"status": "ok"}


app.include_router(api)
