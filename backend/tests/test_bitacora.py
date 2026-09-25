from datetime import datetime, timedelta, timezone
from io import BytesIO

from PIL import Image


def make_space(client, **kw):
    res = client.post("/api/spaces", json={"name": "Carpa A", **kw})
    assert res.status_code == 201
    return res.json()


def make_plant(client, space_id, strain="Lemon Haze", phenotype="P-2"):
    res = client.post(
        f"/api/spaces/{space_id}/plants", json={"strain": strain, "phenotype": phenotype}
    )
    assert res.status_code == 201
    return res.json()


def jpeg_bytes() -> bytes:
    buf = BytesIO()
    Image.new("RGB", (3000, 1000), "green").save(buf, "JPEG")
    return buf.getvalue()


def test_space_with_plants_mirrors_mockup(client):
    space = make_space(client)
    p1 = make_plant(client, space["id"])
    p2 = make_plant(client, space["id"], phenotype="P-5")
    make_plant(client, space["id"], strain="Northern Lights", phenotype="P-1")

    assert (p1["number"], p2["number"]) == (1, 2)
    assert p1["stage"] == "vegetativa"  # hereda la etapa del espacio

    client.post(
        f"/api/plants/{p1['id']}/waterings",
        json={"ec_in": 1.36, "ec_runoff": 1.75, "ph_in": 6.07},
    )

    detail = client.get(f"/api/spaces/{space['id']}").json()
    assert detail["plant_count"] == 3
    assert detail["strain_count"] == 2
    assert detail["plants"][0]["last_watering"]["ec_runoff"] == 1.75
    assert detail["plants"][1]["last_watering"] is None
    assert detail["last_watering_at"] is not None


def test_watering_validation(client):
    space = make_space(client)
    plant = make_plant(client, space["id"])
    res = client.post(f"/api/plants/{plant['id']}/waterings", json={"ph_in": 15})
    assert res.status_code == 422


def test_stage_changes_and_backdating(client):
    space = make_space(client)
    plant = make_plant(client, space["id"])

    now = datetime.now(timezone.utc)
    client.post(f"/api/plants/{plant['id']}/stage", json={"stage": "floracion"})
    # Un evento anterior no debe pasar a ser la etapa actual
    res = client.post(
        f"/api/plants/{plant['id']}/stage",
        json={"stage": "plantula", "at": (now - timedelta(days=30)).isoformat()},
    )
    body = res.json()
    assert body["stage"] == "floracion"
    assert [e["stage"] for e in body["stage_history"]] == ["plantula", "vegetativa", "floracion"]


def test_space_stage_applies_to_plants(client):
    space = make_space(client)
    make_plant(client, space["id"])
    res = client.post(
        f"/api/spaces/{space['id']}/stage", json={"stage": "floracion", "apply_to_plants": True}
    )
    body = res.json()
    assert body["stage"] == "floracion"
    assert body["plants"][0]["stage"] == "floracion"


def test_note_with_photo_and_activity(client):
    space = make_space(client)
    plant = make_plant(client, space["id"])
    client.post(f"/api/plants/{plant['id']}/waterings", json={"ec_in": 1.4})

    res = client.post(
        "/api/notes",
        data={
            "space_id": space["id"],
            "plant_id": plant["id"],
            "text": "Hojas inferiores amarillean",
        },
        files=[("photos", ("hoja.jpg", jpeg_bytes(), "image/jpeg"))],
    )
    assert res.status_code == 201
    note = res.json()
    assert len(note["photos"]) == 1

    photo = client.get(note["photos"][0]["url"])
    assert photo.status_code == 200
    assert max(Image.open(BytesIO(photo.content)).size) == 2048  # reducida

    kinds = {i["kind"] for i in client.get(f"/api/spaces/{space['id']}/activity").json()}
    assert kinds == {"riego", "nota", "etapa"}

    assert client.delete(f"/api/notes/{note['id']}").status_code == 204
    assert client.get(note["photos"][0]["url"]).status_code == 404


def test_invalid_photo_rejected(client):
    space = make_space(client)
    res = client.post(
        "/api/notes",
        data={"space_id": space["id"], "text": "x"},
        files=[("photos", ("x.jpg", b"no soy una imagen", "image/jpeg"))],
    )
    assert res.status_code == 422


def test_reservoir_log(client):
    space = make_space(client, system_type="hidro")
    res = client.post(
        f"/api/spaces/{space['id']}/reservoir",
        json={
            "kind": "cambio",
            "ec": 1.2,
            "ph": 5.8,
            "volume_l": 40,
            "nutrients": [{"name": "Grow", "dose": "2 ml/L"}],
        },
    )
    assert res.status_code == 201
    logs = client.get(f"/api/spaces/{space['id']}/reservoir").json()
    assert logs[0]["nutrients"][0]["name"] == "Grow"
    activity = client.get(f"/api/spaces/{space['id']}/activity").json()
    assert activity[0]["kind"] == "tanque"


def test_other_owner_cannot_access(client):
    from app.db import SessionLocal
    from app.models import Space, User

    with SessionLocal() as db:
        other = User(email="otro@x.com", password_hash="x")
        db.add(other)
        db.flush()
        db.add(Space(owner_id=other.id, name="Ajeno"))
        db.commit()
        foreign_id = db.query(Space).filter_by(name="Ajeno").one().id

    assert client.get(f"/api/spaces/{foreign_id}").status_code == 404
    assert all(s["name"] != "Ajeno" for s in client.get("/api/spaces").json())


def test_plant_created_mid_stage(client):
    space = make_space(client)
    started = (datetime.now(timezone.utc) - timedelta(days=23)).isoformat()
    res = client.post(
        f"/api/spaces/{space['id']}/plants",
        json={"strain": "Lemon Haze", "stage": "vegetativa", "stage_started_at": started},
    )
    assert res.json()["stage_started_at"][:10] == started[:10]
