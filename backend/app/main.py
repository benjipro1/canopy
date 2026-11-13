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


def bootstrap_admin() -> None:
    """Crea el usuario inicial desde ADMIN_EMAIL / ADMIN_PASSWORD si aún no hay usuarios."""
    settings = get_settings()
    if not (settings.admin_email and settings.admin_password):
        return
    with SessionLocal() as db:
        if db.scalar(select(User.id).limit(1)) is not None:
            return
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
