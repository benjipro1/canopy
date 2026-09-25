from datetime import datetime, timedelta, timezone
from typing import Literal

from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect
from sqlalchemy import func, literal_column, select
from sqlalchemy.orm import Session

from app.alerts import effective_ranges
from app.db import SessionLocal, get_db, utcnow
from app.live import hub
from app.models import Device, Reading, Space, User
from app.schemas import DeviceOut, EnvironmentOut, RangeOut, ReadingOut, SeriesOut, SeriesPoint
from app.security import COOKIE_NAME, current_user, user_from_token
from app.services import get_space

router = APIRouter(tags=["ambiente"])

Range = Literal["24h", "7d", "30d", "ciclo"]
RANGE_SPAN = {"24h": timedelta(hours=24), "7d": timedelta(days=7), "30d": timedelta(days=30)}
# Tamaños de intervalo posibles; se usa el menor que deje <= MAX_POINTS puntos
BUCKETS = [300, 900, 1800, 3600, 3 * 3600, 6 * 3600, 12 * 3600, 86400]
MAX_POINTS = 400


def pick_bucket(span: timedelta) -> int:
    seconds = span.total_seconds()
    return next((b for b in BUCKETS if seconds / b <= MAX_POINTS), BUCKETS[-1])


@router.get("/spaces/{space_id}/environment", response_model=EnvironmentOut)
def environment(space_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    """Última lectura del espacio y estado de sus nodos (tarjeta de ambiente)."""
    space = get_space(db, user, space_id)
    latest = db.scalar(
        select(Reading).where(Reading.space_id == space.id).order_by(Reading.time.desc()).limit(1)
    )
    devices = db.scalars(select(Device).where(Device.space_id == space.id).order_by(Device.id))
    return EnvironmentOut(
        reading=ReadingOut.model_validate(latest) if latest else None,
        devices=[DeviceOut.from_device(d) for d in devices],
        ranges={m: RangeOut(min=lo, max=hi) for m, (lo, hi) in effective_ranges(db, space).items()},
    )


def _series_postgres(db: Session, space_id: int, since: datetime, bucket: int):
    t = func.time_bucket(literal_column(f"INTERVAL '{bucket} seconds'"), Reading.time).label("t")
    query = (
        select(
            t,
            func.avg(Reading.temp),
            func.avg(Reading.rh),
            func.avg(Reading.lux),
            func.avg(Reading.vpd),
        )
        .where(Reading.space_id == space_id, Reading.time >= since)
        .group_by(t)
        .order_by(t)
    )
    return [
        SeriesPoint(t=row[0], temp=row[1], rh=row[2], lux=row[3], vpd=row[4])
        for row in db.execute(query)
    ]


def _series_python(db: Session, space_id: int, since: datetime, bucket: int):
    """Equivalente portable (SQLite en desarrollo y pruebas)."""
    rows = db.execute(
        select(Reading.time, Reading.temp, Reading.rh, Reading.lux, Reading.vpd)
        .where(Reading.space_id == space_id, Reading.time >= since)
        .order_by(Reading.time)
    )
    groups: dict[int, list[list[float]]] = {}
    for time, *values in rows:
        key = int(time.timestamp()) // bucket * bucket
        sums = groups.setdefault(key, [[], [], [], []])
        for i, value in enumerate(values):
            if value is not None:
                sums[i].append(value)
    avg = lambda xs: sum(xs) / len(xs) if xs else None  # noqa: E731
    return [
        SeriesPoint(
            t=datetime.fromtimestamp(key, timezone.utc),
            temp=avg(v[0]),
            rh=avg(v[1]),
            lux=avg(v[2]),
            vpd=avg(v[3]),
        )
        for key, v in groups.items()
    ]


@router.get("/spaces/{space_id}/readings", response_model=SeriesOut)
def readings(
    space_id: int,
    range: Range = "24h",
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    """Historial agregado por intervalos para las gráficas."""
    space: Space = get_space(db, user, space_id)
    now = utcnow()
    since = space.stage_started_at if range == "ciclo" else now - RANGE_SPAN[range]
    bucket = pick_bucket(now - since)
    series = _series_postgres if db.bind.dialect.name == "postgresql" else _series_python
    points = series(db, space.id, since, bucket)
    for p in points:
        for key in ("temp", "rh", "lux", "vpd"):
            value = getattr(p, key)
            if value is not None:
                setattr(p, key, round(value, 0 if key == "lux" else 2))
    return SeriesOut(range=range, since=since, bucket_seconds=bucket, points=points)


@router.websocket("/ws")
async def live(ws: WebSocket):
    """Eventos en vivo (lecturas nuevas y cambios de estado de nodos) para el usuario de la sesión."""
    with SessionLocal() as db:
        user = user_from_token(db, ws.cookies.get(COOKIE_NAME))
    if user is None:
        await ws.close(code=4401)
        return
    await ws.accept()
    hub.connect(user.id, ws)
    try:
        while True:
            await ws.receive_text()  # el cliente solo manda pings
    except WebSocketDisconnect:
        pass
    finally:
        hub.disconnect(user.id, ws)
