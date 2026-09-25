"""Motor de alertas.

- Rango: una métrica fuera de [min, max] durante `alert_sustain_s` abre una alerta; vuelve a cerrarse
  cuando pasa el mismo tiempo dentro del rango (histéresis temporal: un pico aislado no avisa).
  El VPD solo se vigila con luces encendidas (de noche los estomas están cerrados).
- Offline: un nodo asignado sin lecturas por `device_offline_after_s`.
- Riego: una planta sin riego por más de `watering_reminder_hours` del espacio.
- Resumen diario por Telegram a la hora elegida por el usuario.

Todas las funciones son síncronas y reciben la sesión: se llaman desde el hilo de MQTT,
el hilo de tareas periódicas y los endpoints.
"""

import html
import logging
from dataclasses import dataclass
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import utcnow
from app.live import hub
from app.models import (
    Alert,
    AlertKind,
    AlertRule,
    AlertStatus,
    Device,
    Plant,
    Reading,
    Space,
    User,
    Watering,
)
from app.telegram import bot

log = logging.getLogger("canopy.alerts")

OPEN = (AlertStatus.pendiente, AlertStatus.activa)
# Lecturas más viejas que esto (reenvíos, historial) no disparan alertas
EVALUATE_MAX_AGE = timedelta(minutes=10)


@dataclass(frozen=True)
class MetricInfo:
    label: str
    unit: str
    digits: int

    def fmt(self, value: float | None) -> str:
        if value is None:
            return "—"
        text = f"{value:.{self.digits}f}"
        return f"{text} {self.unit}" if self.unit != "%" else f"{text}%"


METRICS = {
    "temp": MetricInfo("Temperatura", "°C", 1),
    "rh": MetricInfo("Humedad", "%", 0),
    "vpd": MetricInfo("VPD", "kPa", 2),
    "lux": MetricInfo("Luz", "lx", 0),
}


# --- Rangos ---
def effective_ranges(db: Session, space: Space) -> dict[str, tuple[float | None, float | None]]:
    """Rango vigente por métrica: la regla de la etapa actual pisa a la general."""
    rules = db.scalars(select(AlertRule).where(AlertRule.space_id == space.id)).all()
    ranges: dict[str, tuple[float | None, float | None]] = {}
    for rule in sorted(rules, key=lambda r: r.stage is not None):  # generales primero
        if rule.stage is None or rule.stage == space.stage:
            if rule.min is not None or rule.max is not None:
                ranges[rule.metric] = (rule.min, rule.max)
    return ranges


def classify(value: float, low: float | None, high: float | None) -> str | None:
    if high is not None and value > high:
        return "alta"
    if low is not None and value < low:
        return "baja"
    return None


# --- Textos ---
def _tz(user: User) -> ZoneInfo:
    try:
        return ZoneInfo(user.timezone or "UTC")
    except ZoneInfoNotFoundError:
        return ZoneInfo("UTC")


def _duration(delta: timedelta) -> str:
    minutes = int(delta.total_seconds() // 60)
    if minutes < 60:
        return f"{max(minutes, 1)} min"
    hours, minutes = divmod(minutes, 60)
    if hours < 48:
        return f"{hours} h {minutes} min" if minutes else f"{hours} h"
    return f"{hours // 24} días"


def describe(db: Session, alert: Alert) -> tuple[str, str]:
    """(título, detalle) legibles de una alerta, para el dashboard y Telegram."""
    space = db.get(Space, alert.space_id)
    where = space.name if space else "?"
    resolved = alert.status == AlertStatus.resuelta
    end = alert.ended_at or utcnow()
    since = alert.confirmed_at or alert.started_at

    if alert.kind == AlertKind.rango and alert.metric in METRICS:
        info = METRICS[alert.metric]
        if resolved:
            return (
                f"{info.label} normalizada",
                f"{where} · {info.fmt(alert.value)} · duró {_duration(end - since)} (pico {info.fmt(alert.peak)})",
            )
        limit = "máx" if alert.direction == "alta" else "mín"
        return (
            f"{info.label} {alert.direction}",
            f"{where} · {info.fmt(alert.value)} ({limit} {info.fmt(alert.threshold)})",
        )

    if alert.kind == AlertKind.offline:
        device = db.get(Device, alert.device_pk) if alert.device_pk else None
        name = (device.name or device.device_id) if device else "Sensor"
        if resolved:
            return f"{name} volvió a reportar", f"{where} · estuvo desconectado {_duration(end - since)}"
        return f"{name} sin reportar", f"{where} · desde hace {_duration(utcnow() - since)}"

    if alert.kind == AlertKind.riego:
        plant = db.get(Plant, alert.plant_id) if alert.plant_id else None
        label = f"Planta {plant.number:02d} · {plant.strain}" if plant else "Planta"
        if resolved:
            return f"{label} regada", where
        return f"{label} sin riego", f"{where} · más de {space.watering_reminder_hours if space else '?'} h"

    return "Alerta", where


def _notify(db: Session, alert: Alert) -> None:
    """Avisa al dashboard (WebSocket) y, si corresponde, por Telegram."""
    hub.send_threadsafe(alert.owner_id, {"type": "alert", "space_id": alert.space_id})
    user = db.get(User, alert.owner_id)
    if user is None or not user.telegram_chat_id:
        return
    title, detail = describe(db, alert)
    icon = "✅" if alert.status == AlertStatus.resuelta else {"riego": "💧", "offline": "📡"}.get(alert.kind, "⚠️")
    bot.send(user.telegram_chat_id, f"{icon} <b>{html.escape(title)}</b>\n{html.escape(detail)}")


def _open_alert(db: Session, **filters) -> Alert | None:
    return db.scalar(
        select(Alert).where(Alert.status.in_(OPEN), *[getattr(Alert, k) == v for k, v in filters.items()])
    )


# --- Evaluación en cada lectura ---
def evaluate_reading(db: Session, device: Device, reading: Reading, now: datetime | None = None) -> None:
    now = now or utcnow()
    if device.owner_id is None or device.space_id is None or now - reading.time > EVALUATE_MAX_AGE:
        return
    to_notify: list[Alert] = []

    # El nodo volvió: cierra su alerta de desconexión
    offline = _open_alert(db, kind=AlertKind.offline, device_pk=device.id)
    if offline:
        offline.status, offline.ended_at = AlertStatus.resuelta, reading.time
        to_notify.append(offline)

    space = db.get(Space, device.space_id)
    ranges = effective_ranges(db, space)
    settings = get_settings()
    sustain = timedelta(seconds=settings.alert_sustain_s)
    t = reading.time
    # Sin sensor de luz no se sabe si es de noche: se vigila siempre
    lights_off = reading.lux is not None and reading.lux < settings.lights_on_lux

    for metric in METRICS:
        alert = _open_alert(db, kind=AlertKind.rango, space_id=space.id, metric=metric)
        if metric not in ranges or (metric == "vpd" and lights_off):
            # Se borró la regla, o se apagaron las luces: se cierra sin avisar
            if alert and alert.status == AlertStatus.pendiente:
                db.delete(alert)
            elif alert:
                alert.status, alert.ended_at = AlertStatus.resuelta, t
            continue
        value = getattr(reading, metric)
        if value is None:
            continue
        low, high = ranges[metric]
        direction = classify(value, low, high)

        if direction:
            threshold = high if direction == "alta" else low
            if alert is None:
                db.add(
                    Alert(
                        owner_id=space.owner_id,
                        space_id=space.id,
                        kind=AlertKind.rango,
                        metric=metric,
                        direction=direction,
                        threshold=threshold,
                        value=value,
                        peak=value,
                        started_at=t,
                    )
                )
                continue
            alert.value, alert.recovering_since = value, None
            if alert.direction != direction:
                alert.direction, alert.peak = direction, value
            alert.threshold = threshold
            alert.peak = max(alert.peak, value) if direction == "alta" else min(alert.peak, value)
            if alert.status == AlertStatus.pendiente and t - alert.started_at >= sustain:
                alert.status, alert.confirmed_at = AlertStatus.activa, t
                to_notify.append(alert)
        elif alert:
            alert.value = value
            if alert.status == AlertStatus.pendiente:
                db.delete(alert)  # fue un pico: nunca se confirmó
            elif alert.recovering_since is None:
                alert.recovering_since = t
            elif t - alert.recovering_since >= sustain:
                alert.status, alert.ended_at = AlertStatus.resuelta, t
                to_notify.append(alert)

    db.commit()
    for alert in to_notify:
        _notify(db, alert)


# --- Revisiones periódicas ---
def check_devices(db: Session, now: datetime | None = None) -> None:
    """Abre una alerta si un nodo asignado deja de reportar."""
    now = now or utcnow()
    limit = timedelta(seconds=get_settings().device_offline_after_s)
    devices = db.scalars(
        select(Device).where(Device.owner_id.is_not(None), Device.space_id.is_not(None))
    ).all()
    for device in devices:
        silent = device.last_seen is None or now - device.last_seen > limit
        if not silent or _open_alert(db, kind=AlertKind.offline, device_pk=device.id):
            continue
        alert = Alert(
            owner_id=device.owner_id,
            space_id=device.space_id,
            kind=AlertKind.offline,
            status=AlertStatus.activa,
            device_pk=device.id,
            started_at=device.last_seen or now,
            confirmed_at=device.last_seen or now,
        )
        db.add(alert)
        db.commit()
        _notify(db, alert)


def check_watering(db: Session, now: datetime | None = None) -> None:
    """Recordatorio para plantas que pasaron más de N horas sin riego."""
    now = now or utcnow()
    spaces = db.scalars(
        select(Space).where(Space.watering_reminder_hours.is_not(None), Space.archived.is_(False))
    ).all()
    for space in spaces:
        limit = timedelta(hours=space.watering_reminder_hours)
        for plant in space.plants:
            if not plant.active or _open_alert(db, kind=AlertKind.riego, plant_id=plant.id):
                continue
            last = db.scalar(select(func.max(Watering.at)).where(Watering.plant_id == plant.id))
            if now - (last or plant.created_at) <= limit:
                continue
            alert = Alert(
                owner_id=space.owner_id,
                space_id=space.id,
                kind=AlertKind.riego,
                status=AlertStatus.activa,
                plant_id=plant.id,
                started_at=now,
                confirmed_at=now,
            )
            db.add(alert)
            db.commit()
            _notify(db, alert)


def resolve_watering(db: Session, plant_id: int, at: datetime) -> None:
    """Se registró un riego: cierra el recordatorio de esa planta (sin avisar)."""
    alert = _open_alert(db, kind=AlertKind.riego, plant_id=plant_id)
    if alert:
        alert.status, alert.ended_at = AlertStatus.resuelta, at
        db.commit()
        hub.send_threadsafe(alert.owner_id, {"type": "alert", "space_id": alert.space_id})


# --- Resumen diario ---
def build_summary(db: Session, user: User, now: datetime | None = None) -> str:
    now = now or utcnow()
    since = now - timedelta(hours=24)
    local = now.astimezone(_tz(user))
    lines = [f"🌿 <b>Resumen Canopy</b> · {local:%d/%m}"]
    spaces = db.scalars(
        select(Space).where(Space.owner_id == user.id, Space.archived.is_(False)).order_by(Space.id)
    ).all()
    for space in spaces:
        lines.append(f"\n<b>{html.escape(space.name)}</b>")
        stats = db.execute(
            select(
                *[
                    agg(getattr(Reading, m))
                    for m in ("temp", "rh", "vpd")
                    for agg in (func.min, func.avg, func.max)
                ]
            ).where(Reading.space_id == space.id, Reading.time >= since)
        ).one()
        for i, metric in enumerate(("temp", "rh", "vpd")):
            low, avg, high = stats[i * 3 : i * 3 + 3]
            if avg is not None:
                info = METRICS[metric]
                lines.append(
                    f"{info.label}: {info.fmt(avg)} (mín {info.fmt(low)} · máx {info.fmt(high)})"
                )
        waterings = db.scalar(
            select(func.count(Watering.id))
            .join(Plant)
            .where(Plant.space_id == space.id, Watering.at >= since)
        )
        alerts = db.scalar(
            select(func.count(Alert.id)).where(
                Alert.space_id == space.id,
                Alert.status != AlertStatus.pendiente,
                Alert.confirmed_at >= since,
            )
        )
        lines.append(f"Riegos: {waterings} · Alertas: {alerts}")
        active = db.scalars(
            select(Alert).where(Alert.space_id == space.id, Alert.status == AlertStatus.activa)
        ).all()
        for alert in active:
            title, _ = describe(db, alert)
            lines.append(f"⚠️ {html.escape(title)}")
    if not spaces:
        lines.append("Sin espacios activos.")
    return "\n".join(lines)


def check_summaries(db: Session, now: datetime | None = None) -> None:
    now = now or utcnow()
    users = db.scalars(
        select(User).where(User.summary_hour.is_not(None), User.telegram_chat_id.is_not(None))
    ).all()
    for user in users:
        local = now.astimezone(_tz(user))
        if local.hour >= user.summary_hour and user.last_summary_on != local.date():
            user.last_summary_on = local.date()
            db.commit()
            bot.send(user.telegram_chat_id, build_summary(db, user, now))


def run_periodic_checks(db: Session, now: datetime | None = None) -> None:
    for check in (check_devices, check_watering, check_summaries):
        try:
            check(db, now)
        except Exception:
            db.rollback()
            log.exception("Falló %s", check.__name__)


# --- Comandos del bot ---
def handle_command(db: Session, chat_id: str, text: str) -> str | None:
    command, _, arg = text.partition(" ")
    command = command.split("@")[0].lower()

    if command == "/start" and arg:
        user_id = bot.consume_link_code(arg.strip())
        user = db.get(User, user_id) if user_id else None
        if user is None:
            return "El código de vinculación no es válido o venció. Genera uno nuevo en Ajustes."
        user.telegram_chat_id = chat_id
        db.commit()
        hub.send_threadsafe(user.id, {"type": "notifications"})
        return "✅ <b>Canopy vinculado.</b>\nAquí recibirás las alertas. Escribe /estado para ver tus espacios."

    user = db.scalar(select(User).where(User.telegram_chat_id == chat_id))
    if user is None:
        return "Hola 👋 Para recibir alertas, vincula este chat desde <b>Ajustes → Telegram</b> en Canopy."

    if command == "/estado":
        lines = []
        for space in db.scalars(
            select(Space).where(Space.owner_id == user.id, Space.archived.is_(False)).order_by(Space.id)
        ):
            reading = db.scalar(
                select(Reading).where(Reading.space_id == space.id).order_by(Reading.time.desc()).limit(1)
            )
            lines.append(f"<b>{html.escape(space.name)}</b>")
            if reading:
                values = " · ".join(
                    METRICS[m].fmt(getattr(reading, m))
                    for m in ("temp", "rh", "vpd")
                    if getattr(reading, m) is not None
                )
                lines.append(f"{values} ({_duration(utcnow() - reading.time)} atrás)")
            else:
                lines.append("Sin sensor")
            for alert in db.scalars(
                select(Alert).where(Alert.space_id == space.id, Alert.status == AlertStatus.activa)
            ):
                lines.append(f"⚠️ {html.escape(describe(db, alert)[0])}")
        return "\n".join(lines) or "No tienes espacios todavía."

    if command == "/resumen":
        return build_summary(db, user)

    return "Comandos: /estado · /resumen"
