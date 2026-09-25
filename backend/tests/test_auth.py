from tests.conftest import EMAIL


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
