"""Procesa los mensajes de los nodos. No depende de MQTT: recibe el tópico ya separado y el payload."""

import json
import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import utcnow
from app.models import Device, Reading
from app.vpd import leaf_vpd

log = logging.getLogger("canopy.ingest")

# Rangos físicos posibles; fuera de ellos el valor se descarta (lectura corrupta del sensor)
VALID = {"temp": (-40.0, 85.0), "rh": (0.0, 100.0), "lux": (0.0, 200_000.0)}
MAX_PAST = timedelta(days=7)
MAX_FUTURE = timedelta(minutes=5)


def _number(payload: dict, key: str) -> float | None:
    value = payload.get(key)
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    low, high = VALID[key]
    if not low <= value <= high:
        log.warning("Valor fuera de rango descartado: %s=%s", key, value)
        return None
    return float(value)


def _timestamp(payload: dict, now: datetime) -> datetime:
    """Usa el `ts` del nodo (epoch en segundos o ISO 8601) si es razonable; si no, la hora del servidor.
    Así un nodo sin NTP o con reloj desfasado no ensucia el historial."""
    raw = payload.get("ts")
    ts: datetime | None = None
    try:
        if isinstance(raw, (int, float)) and not isinstance(raw, bool):
            ts = datetime.fromtimestamp(raw, timezone.utc)
        elif isinstance(raw, str):
            ts = datetime.fromisoformat(raw.replace("Z", "+00:00"))
            if ts.tzinfo is None:
                ts = ts.replace(tzinfo=timezone.utc)
    except (ValueError, OverflowError, OSError):
        ts = None
    if ts is None or not (now - MAX_PAST <= ts <= now + MAX_FUTURE):
        return now
    return ts


def get_or_create_device(db: Session, device_id: str) -> Device:
    device = db.scalar(select(Device).where(Device.device_id == device_id))
    if device is None:
        device = Device(device_id=device_id)
        db.add(device)
        db.flush()
        log.info("Nodo nuevo detectado: %s (sin asignar)", device_id)
    return device


def handle_telemetry(
    db: Session, device_id: str, raw: bytes | str, now: datetime | None = None
) -> tuple[Device, Reading] | None:
    """Guarda una lectura. Devuelve (nodo, lectura) o None si el mensaje no sirve."""
    now = now or utcnow()
    try:
        payload = json.loads(raw)
    except (json.JSONDecodeError, UnicodeDecodeError):
        log.warning("Telemetría no es JSON (%s): %r", device_id, raw[:120])
        return None
    if not isinstance(payload, dict):
        return None

    temp, rh, lux = _number(payload, "temp"), _number(payload, "rh"), _number(payload, "lux")
    if temp is None and rh is None and lux is None:
        return None

    device = get_or_create_device(db, device_id)
    time = _timestamp(payload, now)
    if isinstance(payload.get("fw"), str):
        device.firmware = payload["fw"][:40]
    if device.last_seen is None or time > device.last_seen:
        device.last_seen = time
        device.status = "online"

    # Reenvíos del buffer del nodo: si ya existe esa lectura, se ignora
    if db.get(Reading, (device.id, time)) is not None:
        db.commit()
        return None

    vpd = (
        round(leaf_vpd(temp, rh, get_settings().leaf_temp_offset), 3)
        if temp is not None and rh is not None
        else None
    )
    reading = Reading(
        device_pk=device.id,
        time=time,
        space_id=device.space_id,
        temp=temp,
        rh=rh,
        lux=lux,
        vpd=vpd,
    )
    db.add(reading)
    db.commit()
    return device, reading


def handle_status(db: Session, device_id: str, raw: bytes | str) -> Device | None:
    """Mensaje `online` / `offline` (este último lo publica el broker como LWT)."""
    status = raw.decode(errors="ignore") if isinstance(raw, bytes) else raw
    status = status.strip().lower()
    if status not in ("online", "offline"):
        return None
    device = get_or_create_device(db, device_id)
    device.status = status
    if status == "online":
        device.last_seen = utcnow()
    db.commit()
    return device
