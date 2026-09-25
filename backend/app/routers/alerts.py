from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.alerts import describe, effective_ranges
from app.db import get_db
from app.models import Alert, AlertRule, AlertStatus, User
from app.schemas import (
    AlertOut,
    AlertRuleOut,
    AlertSettingsIn,
    AlertSettingsOut,
    NotificationsOut,
    NotificationsUpdate,
    RangeOut,
    TelegramLinkOut,
)
from app.security import current_user
from app.services import get_space
from app.telegram import bot

router = APIRouter(tags=["alertas"])


def alert_out(db: Session, alert: Alert) -> AlertOut:
    title, detail = describe(db, alert)
    columns = {f: getattr(alert, f) for f in AlertOut.model_fields if f not in ("title", "detail")}
    return AlertOut(**columns, title=title, detail=detail)


def _settings_out(db: Session, space) -> AlertSettingsOut:
    rules = db.scalars(
        select(AlertRule).where(AlertRule.space_id == space.id).order_by(AlertRule.metric, AlertRule.stage)
    ).all()
    return AlertSettingsOut(
        rules=[AlertRuleOut.model_validate(r) for r in rules],
        watering_reminder_hours=space.watering_reminder_hours,
        current={m: RangeOut(min=lo, max=hi) for m, (lo, hi) in effective_ranges(db, space).items()},
    )


@router.get("/spaces/{space_id}/alert-settings", response_model=AlertSettingsOut)
def read_alert_settings(space_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    return _settings_out(db, get_space(db, user, space_id))


@router.put("/spaces/{space_id}/alert-settings", response_model=AlertSettingsOut)
def replace_alert_settings(
    space_id: int,
    body: AlertSettingsIn,
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    """Reemplaza todas las reglas del espacio (el formulario siempre manda el conjunto completo)."""
    space = get_space(db, user, space_id)
    keys = [(r.metric, r.stage) for r in body.rules]
    if len(keys) != len(set(keys)):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Hay reglas repetidas para la misma métrica y etapa")
    db.execute(delete(AlertRule).where(AlertRule.space_id == space.id))
    for rule in body.rules:
        db.add(AlertRule(owner_id=user.id, space_id=space.id, **rule.model_dump()))
    space.watering_reminder_hours = body.watering_reminder_hours
    db.commit()
    return _settings_out(db, space)


@router.get("/alerts", response_model=list[AlertOut])
def list_alerts(
    space_id: int | None = None,
    active: bool = False,
    limit: int = Query(default=50, ge=1, le=500),
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    query = select(Alert).where(Alert.owner_id == user.id, Alert.status != AlertStatus.pendiente)
    if space_id is not None:
        query = query.where(Alert.space_id == space_id)
    if active:
        query = query.where(Alert.status == AlertStatus.activa)
    query = query.order_by(Alert.confirmed_at.desc()).limit(limit)
    return [alert_out(db, a) for a in db.scalars(query)]


# --- Notificaciones ---
def _notifications_out(user: User) -> NotificationsOut:
    return NotificationsOut(
        telegram_configured=bot.enabled,
        bot_username=bot.username,
        linked=bool(user.telegram_chat_id),
        summary_hour=user.summary_hour,
        timezone=user.timezone,
    )


@router.get("/notifications", response_model=NotificationsOut)
def read_notifications(user: User = Depends(current_user)):
    return _notifications_out(user)


@router.patch("/notifications", response_model=NotificationsOut)
def update_notifications(
    body: NotificationsUpdate, db: Session = Depends(get_db), user: User = Depends(current_user)
):
    data = body.model_dump(exclude_unset=True)
    if data.get("timezone"):
        try:
            ZoneInfo(data["timezone"])
        except (ZoneInfoNotFoundError, ValueError):
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Zona horaria no válida")
        user.timezone = data["timezone"]
    if "summary_hour" in data:
        user.summary_hour = data["summary_hour"]
        user.last_summary_on = None  # para que el nuevo horario aplique desde hoy
    db.commit()
    return _notifications_out(user)


@router.post("/notifications/telegram/link", response_model=TelegramLinkOut)
def create_telegram_link(user: User = Depends(current_user)):
    if not bot.enabled:
        raise HTTPException(status.HTTP_409_CONFLICT, "El bot de Telegram no está configurado en el servidor")
    code = bot.create_link_code(user.id)
    return TelegramLinkOut(code=code, url=bot.link_url(code))


@router.delete("/notifications/telegram", status_code=status.HTTP_204_NO_CONTENT)
def unlink_telegram(db: Session = Depends(get_db), user: User = Depends(current_user)):
    user.telegram_chat_id = None
    db.commit()


@router.post("/notifications/test", status_code=status.HTTP_202_ACCEPTED)
def send_test(user: User = Depends(current_user)):
    if not (bot.enabled and user.telegram_chat_id):
        raise HTTPException(status.HTTP_409_CONFLICT, "Telegram no está vinculado")
    bot.send(user.telegram_chat_id, "🌿 <b>Prueba de Canopy</b>\nSi lees esto, las alertas llegarán aquí.")
    return {"status": "enviado"}
