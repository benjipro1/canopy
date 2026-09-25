import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI
from sqlalchemy import select

from app.config import get_settings
from app.db import SessionLocal
from app.models import User
from app.live import hub
from app.mqtt import bridge
from app.routers import auth, devices, environment, notes, plants, reservoir, spaces
from app.security import hash_password

logging.basicConfig(level=logging.INFO, format="%(levelname)s [%(name)s] %(message)s")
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


@asynccontextmanager
async def lifespan(app: FastAPI):
    get_settings().upload_dir.mkdir(parents=True, exist_ok=True)
    bootstrap_admin()
    hub.loop = asyncio.get_running_loop()
    bridge.start()
    yield
    bridge.stop()


app = FastAPI(title="Canopy API", version="0.1.0", lifespan=lifespan)

api = APIRouter(prefix="/api")
api.include_router(auth.router)
api.include_router(spaces.router)
api.include_router(plants.router)
api.include_router(notes.router)
api.include_router(reservoir.router)
api.include_router(devices.router)
api.include_router(environment.router)


@api.get("/health", tags=["sistema"])
def health():
    return {"status": "ok"}


app.include_router(api)
