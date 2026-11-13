from datetime import timedelta

import jwt
import pytest
from starlette.websockets import WebSocketDisconnect

from app.config import get_settings
from app.db import utcnow
from app.security import ALGORITHM
from tests.conftest import EMAIL, PASSWORD


def test_requires_login(anon):
    assert anon.get("/api/spaces").status_code == 401


def test_wrong_password(anon):
    res = anon.post("/api/auth/login", json={"email": EMAIL, "password": "nop"})
    assert res.status_code == 401


def test_login_me_logout(client):
    assert client.get("/api/auth/me").json()["email"] == EMAIL
    assert client.post("/api/auth/logout").status_code == 204
    assert client.get("/api/auth/me").status_code == 401


def test_health(anon):
    assert anon.get("/api/health").json() == {"status": "ok"}


def bearer(anon) -> dict:
    res = anon.post("/api/auth/token", json={"email": EMAIL, "password": PASSWORD})
    assert res.status_code == 200
    body = res.json()
    assert body["token_type"] == "bearer" and body["expires_in"] == 30 * 86400
    assert "set-cookie" not in res.headers  # la app nativa no recibe cookie
    return {"Authorization": f"Bearer {body['access_token']}"}


def test_token_wrong_password(anon):
    assert anon.post("/api/auth/token", json={"email": EMAIL, "password": "nop"}).status_code == 401


def test_bearer_auth(anon):
    headers = bearer(anon)
    assert anon.get("/api/auth/me", headers=headers).json()["email"] == EMAIL
    assert anon.get("/api/spaces", headers=headers).status_code == 200
    assert anon.get("/api/auth/me").status_code == 401  # sin header ni cookie


def test_bearer_invalid_or_expired(anon):
    expired = jwt.encode(
        {"sub": "1", "exp": utcnow() - timedelta(minutes=1)}, get_settings().secret_key, algorithm=ALGORITHM
    )
    for token in ("basura", expired):
        assert anon.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401


def test_websocket_bearer(anon):
    with anon.websocket_connect("/api/ws", headers=bearer(anon)) as ws:
        ws.send_text("ping")
    with pytest.raises(WebSocketDisconnect):
        with anon.websocket_connect("/api/ws", headers={"Authorization": "Bearer basura"}):
            pass


def test_openapi_under_api(anon):
    spec = anon.get("/api/openapi.json").json()
    assert spec["components"]["securitySchemes"]["HTTPBearer"]["scheme"] == "bearer"
    ops = [op["operationId"] for path in spec["paths"].values() for op in path.values()]
    assert len(ops) == len(set(ops))
    assert "token" in ops and "list_spaces" in ops
    assert anon.get("/api/docs").status_code == 200
