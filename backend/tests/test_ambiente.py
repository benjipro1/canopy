import json
from datetime import timedelta

import pytest

from app.db import SessionLocal, utcnow
from app.ingest import handle_status, handle_telemetry
from app.live import hub
from app.models import Device, Reading
from app.vpd import leaf_vpd, saturation_vapor_pressure


def telemetry(device_id="nodo-1", **payload):
    body = {"temp": 24.2, "rh": 59.0, "lux": 42200, **payload}
    with SessionLocal() as db:
        return handle_telemetry(db, device_id, json.dumps(body))


def make_space(client, name="Carpa A"):
    return client.post("/api/spaces", json={"name": name}).json()


def claim(client, space_id, device_id="nodo-1"):
    device = next(d for d in client.get("/api/devices").json() if d["device_id"] == device_id)
    res = client.patch(f"/api/devices/{device['id']}", json={"space_id": space_id, "name": "Sensor A"})
    assert res.status_code == 200
    return res.json()


# --- VPD ---
def test_vpd_reference_values():
    # Valores de tablas psicrométricas
    assert saturation_vapor_pressure(25) == pytest.approx(3.169, abs=0.005)
    assert leaf_vpd(25, 60, leaf_offset_c=0) == pytest.approx(1.268, abs=0.005)
    # Hoja 2 °C más fría que el aire -> VPD menor
    assert leaf_vpd(24.2, 59, 2.0) == pytest.approx(0.895, abs=0.01)
    assert leaf_vpd(20, 100, 0) == 0


# --- Ingesta ---
def test_first_message_registers_unassigned_device():
    device, reading = telemetry(fw="0.1.0")
    assert device.owner_id is None and device.space_id is None
    assert device.firmware == "0.1.0" and device.status == "online"
    assert reading.vpd == pytest.approx(0.895, abs=0.01)


def test_invalid_messages_are_ignored():
    with SessionLocal() as db:
        assert handle_telemetry(db, "nodo-1", b"no-json") is None
        assert handle_telemetry(db, "nodo-1", b"[1, 2]") is None
    # Sin ningún valor útil (temp fuera de rango físico)
    assert telemetry(temp=150, rh=None, lux=None) is None


def test_out_of_range_value_is_dropped_but_rest_kept():
    _, reading = telemetry(rh=140)
    assert reading.rh is None and reading.temp == 24.2 and reading.vpd is None


def test_device_timestamp_used_when_sane_and_duplicates_ignored():
    ts = int((utcnow() - timedelta(minutes=10)).timestamp())
    _, reading = telemetry(ts=ts)
    assert int(reading.time.timestamp()) == ts
    assert telemetry(ts=ts) is None  # reenvío del buffer del nodo
    with SessionLocal() as db:
        assert db.query(Reading).count() == 1


def test_bad_device_clock_falls_back_to_server_time():
    _, reading = telemetry(ts=0)  # nodo sin NTP (1970)
    assert abs((utcnow() - reading.time).total_seconds()) < 5


def test_lwt_marks_device_offline(client):
    space = make_space(client)
    telemetry()
    claim(client, space["id"])
    with SessionLocal() as db:
        handle_status(db, "nodo-1", b"offline")
    env = client.get(f"/api/spaces/{space['id']}/environment").json()
    assert env["devices"][0]["online"] is False


# --- API ---
def test_claim_device_then_readings_belong_to_space(client):
    space = make_space(client)
    telemetry()  # antes de asignar: sin espacio
    assert client.get("/api/devices").json()[0]["claimed"] is False

    device = claim(client, space["id"])
    assert device["claimed"] and device["name"] == "Sensor A"

    telemetry(temp=25.0, rh=60.0)
    env = client.get(f"/api/spaces/{space['id']}/environment").json()
    assert env["reading"]["temp"] == 25.0
    assert env["devices"][0]["online"] is True


def test_environment_empty_without_sensor(client):
    space = make_space(client)
    assert client.get(f"/api/spaces/{space['id']}/environment").json() == {
        "reading": None,
        "devices": [],
        "ranges": {},
    }


def test_readings_are_bucketed(client):
    space = make_space(client)
    telemetry()
    claim(client, space["id"])
    now = utcnow()
    for minutes in range(0, 60):  # una hora a 1 lectura/min
        telemetry(ts=int((now - timedelta(minutes=minutes)).timestamp()), temp=20 + minutes % 2)

    series = client.get(f"/api/spaces/{space['id']}/readings?range=24h").json()
    assert series["bucket_seconds"] == 300
    assert 12 <= len(series["points"]) <= 13  # 60 min / 5 min
    assert all(19.9 < p["temp"] < 21.1 for p in series["points"])


def test_other_users_devices_are_hidden(client):
    telemetry(device_id="ajeno")
    with SessionLocal() as db:
        from app.models import User

        other = User(email="otro@x.com", password_hash="x")
        db.add(other)
        db.flush()
        db.query(Device).filter_by(device_id="ajeno").update({"owner_id": other.id})
        db.commit()
    assert client.get("/api/devices").json() == []


def test_websocket_requires_session(anon):
    from starlette.websockets import WebSocketDisconnect

    with pytest.raises(WebSocketDisconnect):
        with anon.websocket_connect("/api/ws") as ws:
            ws.receive_json()


def test_websocket_receives_live_events(client):
    with client.websocket_connect("/api/ws") as ws:
        me = client.get("/api/auth/me").json()
        hub.send_threadsafe(me["id"], {"type": "reading", "space_id": 1})
        assert ws.receive_json() == {"type": "reading", "space_id": 1}


# --- Resumen en la lista de espacios ---
def test_space_list_includes_environment_summary(client):
    con_sensor = make_space(client, "Carpa A")
    sin_sensor = make_space(client, "Carpa B")
    telemetry()
    claim(client, con_sensor["id"])
    telemetry(ts=int((utcnow() - timedelta(minutes=5)).timestamp()), temp=20.0)
    telemetry(temp=25.0, rh=60.0)

    spaces = {s["id"]: s for s in client.get("/api/spaces").json()}
    env = spaces[con_sensor["id"]]["environment"]
    assert env["sensor"] == "en_linea"
    assert env["reading"]["temp"] == 25.0 and env["reading"]["rh"] == 60.0
    assert env["reading"]["vpd"] is not None and env["reading"]["time"]
    assert spaces[sin_sensor["id"]]["environment"] == {"reading": None, "sensor": None}
    # El detalle trae el mismo resumen
    detail = client.get(f"/api/spaces/{con_sensor['id']}").json()
    assert detail["environment"] == env


def test_space_list_marks_silent_sensor(client):
    space = make_space(client)
    telemetry()
    claim(client, space["id"])
    with SessionLocal() as db:
        handle_status(db, "nodo-1", b"offline")
    env = client.get("/api/spaces").json()[0]["environment"]
    assert env["sensor"] == "sin_reportar"


def test_space_list_queries_do_not_grow_with_spaces(client):
    from sqlalchemy import event

    from app.db import engine

    def count_queries():
        statements = []
        listener = lambda *args: statements.append(args[2])  # noqa: E731
        event.listen(engine, "before_cursor_execute", listener)
        try:
            assert client.get("/api/spaces").status_code == 200
        finally:
            event.remove(engine, "before_cursor_execute", listener)
        return sum("readings" in s or "FROM devices" in s for s in statements)

    make_space(client, "Uno")
    one = count_queries()
    assert one == 2  # lecturas + nodos
    for name in ("Dos", "Tres", "Cuatro"):
        make_space(client, name)
    assert count_queries() == one
