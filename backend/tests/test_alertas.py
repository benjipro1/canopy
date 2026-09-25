import json
from datetime import timedelta
from zoneinfo import ZoneInfo

import pytest

from app.alerts import check_devices, check_summaries, check_watering, evaluate_reading, handle_command
from app.db import SessionLocal, utcnow
from app.models import Alert, AlertStatus, Device, User, Watering
from app.telegram import bot
from tests.conftest import EMAIL

MIN = timedelta(minutes=1)


@pytest.fixture
def sent(monkeypatch):
    """Captura los mensajes de Telegram y deja al usuario vinculado."""
    messages: list[str] = []
    monkeypatch.setattr(bot, "send", lambda chat_id, text: messages.append(text))
    with SessionLocal() as db:
        db.query(User).filter_by(email=EMAIL).update({"telegram_chat_id": "123"})
        db.commit()
    return messages


@pytest.fixture
def space(client):
    """Espacio con un nodo vinculado y regla de temperatura 18–28 °C."""
    space = client.post("/api/spaces", json={"name": "Carpa A"}).json()
    ingest(utcnow() - timedelta(hours=1))  # registra el nodo
    device = client.get("/api/devices").json()[0]
    client.patch(f"/api/devices/{device['id']}", json={"space_id": space["id"]})
    res = client.put(
        f"/api/spaces/{space['id']}/alert-settings",
        json={"rules": [{"metric": "temp", "min": 18, "max": 28}]},
    )
    assert res.status_code == 200
    return space


def ingest(at, temp=24.0, rh=60.0, device_id="nodo-1", now=None, lux=None):
    """Como hace el puente MQTT: guarda la lectura y evalúa alertas.
    Por defecto el "ahora" del servidor es la hora de la lectura (simula tiempo real)."""
    from app.ingest import handle_telemetry

    payload = json.dumps({"ts": int(at.timestamp()), "temp": temp, "rh": rh, "lux": lux})
    with SessionLocal() as db:
        result = handle_telemetry(db, device_id, payload, now=now or at)
        if result:
            evaluate_reading(db, *result, now=now or at)


def alerts(**filters):
    with SessionLocal() as db:
        return db.query(Alert).filter_by(**filters).all()


def test_sustained_out_of_range_opens_and_closes_once(space, sent):
    t = utcnow() - timedelta(minutes=20)
    ingest(t, temp=26)
    for i in range(1, 5):  # 4 lecturas a 30 °C, una por minuto
        ingest(t + i * MIN, temp=30 + i * 0.1)
    [alert] = alerts(kind="rango")
    assert alert.status == AlertStatus.activa and alert.direction == "alta"
    assert alert.peak == pytest.approx(30.4)
    assert len(sent) == 1 and "Temperatura alta" in sent[0] and "máx 28.0 °C" in sent[0]

    for i in range(5, 9):  # vuelve al rango y se mantiene 3 min
        ingest(t + i * MIN, temp=25)
    [alert] = alerts(kind="rango")
    assert alert.status == AlertStatus.resuelta
    assert len(sent) == 2 and "normalizada" in sent[1]


def test_isolated_spike_does_not_alert(space, sent):
    t = utcnow() - timedelta(minutes=10)
    ingest(t, temp=31)
    ingest(t + MIN, temp=24)
    assert alerts(kind="rango") == [] and sent == []


def test_old_readings_do_not_trigger_alerts(space, sent):
    old = utcnow() - timedelta(hours=2)  # reenvío de buffer / historial
    for i in range(5):
        ingest(old + i * MIN, temp=35, now=utcnow())
    assert alerts(kind="rango") == []


def test_stage_rule_overrides_general_rule(client, space):
    sid = space["id"]
    rules = [
        {"metric": "vpd", "min": 0.8, "max": 1.2},
        {"metric": "vpd", "stage": "floracion", "min": 1.2, "max": 1.6},
    ]
    current = client.put(f"/api/spaces/{sid}/alert-settings", json={"rules": rules}).json()["current"]
    assert current["vpd"] == {"min": 0.8, "max": 1.2}

    client.post(f"/api/spaces/{sid}/stage", json={"stage": "floracion"})
    env = client.get(f"/api/spaces/{sid}/environment").json()
    assert env["ranges"]["vpd"] == {"min": 1.2, "max": 1.6}
    assert "temp" not in env["ranges"]  # la regla de temp se reemplazó


def test_rule_validation(client, space):
    url = f"/api/spaces/{space['id']}/alert-settings"
    assert client.put(url, json={"rules": [{"metric": "temp", "min": 30, "max": 20}]}).status_code == 422
    assert client.put(url, json={"rules": [{"metric": "temp"}]}).status_code == 422
    twice = [{"metric": "rh", "max": 70}, {"metric": "rh", "min": 40}]
    assert client.put(url, json={"rules": twice}).status_code == 422


def test_device_offline_and_back(space, sent):
    with SessionLocal() as db:
        db.query(Device).update({"last_seen": utcnow() - timedelta(minutes=10)})
        db.commit()
        check_devices(db)
        check_devices(db)  # no duplica
    [alert] = alerts(kind="offline")
    assert alert.status == AlertStatus.activa
    assert len(sent) == 1 and "sin reportar" in sent[0]

    ingest(utcnow())
    [alert] = alerts(kind="offline")
    assert alert.status == AlertStatus.resuelta
    assert "volvió a reportar" in sent[1]


def test_watering_reminder(client, space, sent):
    sid = space["id"]
    plant = client.post(f"/api/spaces/{sid}/plants", json={"strain": "Lemon Haze"}).json()
    client.put(f"/api/spaces/{sid}/alert-settings", json={"rules": [], "watering_reminder_hours": 24})
    client.post(f"/api/plants/{plant['id']}/waterings", json={"ec_in": 1.4})
    with SessionLocal() as db:
        db.query(Watering).update({"at": utcnow() - timedelta(hours=30)})
        db.commit()
        check_watering(db)
    [alert] = alerts(kind="riego")
    assert alert.status == AlertStatus.activa and "Planta 01" in sent[-1] and "sin riego" in sent[-1]
    assert client.get(f"/api/spaces/{sid}").json()["active_alerts"] == 1

    client.post(f"/api/plants/{plant['id']}/waterings", json={"ec_in": 1.4})
    assert alerts(kind="riego")[0].status == AlertStatus.resuelta
    kinds = [i["kind"] for i in client.get(f"/api/spaces/{sid}/activity").json()]
    assert "alerta" in kinds


def test_daily_summary_sent_once_per_day(client, space, sent):
    client.patch("/api/notifications", json={"summary_hour": 8, "timezone": "America/Santiago"})
    ingest(utcnow() - 5 * MIN, temp=25)
    with SessionLocal() as db:
        now = utcnow()
        local_hour = now.astimezone(ZoneInfo("America/Santiago")).hour
        db.query(User).update({"summary_hour": local_hour})
        db.commit()
        check_summaries(db, now)
        check_summaries(db, now)
    assert len(sent) == 1
    assert "Resumen Canopy" in sent[0] and "Carpa A" in sent[0] and "Temperatura: 25.0 °C" in sent[0]


def test_notifications_settings_validation(client):
    assert client.patch("/api/notifications", json={"timezone": "Marte/Base"}).status_code == 422
    assert client.patch("/api/notifications", json={"summary_hour": 25}).status_code == 422
    body = client.patch("/api/notifications", json={"summary_hour": 9, "timezone": "America/Santiago"}).json()
    assert body["summary_hour"] == 9 and body["timezone"] == "America/Santiago"
    assert body["linked"] is False


def test_telegram_link_and_commands(client, space):
    me = client.get("/api/auth/me").json()
    code = bot.create_link_code(me["id"])
    with SessionLocal() as db:
        assert "vinculado" in handle_command(db, "999", f"/start {code}")
        assert "no es válido" in handle_command(db, "555", f"/start {code}")  # un solo uso
        assert "vincula este chat" in handle_command(db, "555", "/estado")
        ingest(utcnow(), temp=24.5)
        assert "Carpa A" in handle_command(db, "999", "/estado")
    assert client.get("/api/notifications").json()["linked"] is True
    assert client.delete("/api/notifications/telegram").status_code == 204
    assert client.get("/api/notifications").json()["linked"] is False


def test_vpd_ignored_with_lights_off(client, space, sent):
    client.put(
        f"/api/spaces/{space['id']}/alert-settings",
        json={"rules": [{"metric": "vpd", "min": 0.8, "max": 1.2}]},
    )
    t = utcnow() - timedelta(minutes=20)
    for i in range(5):  # de noche: VPD bajo (≈0.4) pero luces apagadas
        ingest(t + i * MIN, temp=21, rh=70, lux=0)
    assert alerts(kind="rango") == []
    for i in range(5, 10):  # luces encendidas con el mismo VPD bajo: ahora sí avisa
        ingest(t + i * MIN, temp=21, rh=70, lux=40000)
    [alert] = alerts(kind="rango")
    assert alert.metric == "vpd" and alert.status == AlertStatus.activa
    ingest(t + 10 * MIN, temp=21, rh=70, lux=0)  # se apagan: se cierra sin avisar
    assert alerts(kind="rango")[0].status == AlertStatus.resuelta
    assert len(sent) == 1


def test_telegram_token_never_logged(monkeypatch):
    from app.config import get_settings

    monkeypatch.setattr(get_settings(), "telegram_bot_token", "123:SECRETO")
    assert "SECRETO" not in bot._redact("GET https://api.telegram.org/bot123:SECRETO/getMe failed")
    import logging

    import app.main  # noqa: F401  (configura los loggers)

    assert logging.getLogger("httpx").getEffectiveLevel() >= logging.WARNING
