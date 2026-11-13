import os
import tempfile
from pathlib import Path

_tmp = Path(tempfile.mkdtemp(prefix="canopy-test-"))
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp / 'test.db'}"
os.environ["UPLOAD_DIR"] = str(_tmp / "uploads")
os.environ["SECRET_KEY"] = "clave-de-pruebas-de-32-bytes-o-mas"
os.environ["ADMIN_EMAIL"] = ""
os.environ["ADMIN_PASSWORD"] = ""

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.db import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models import User  # noqa: E402
from app.security import hash_password  # noqa: E402

EMAIL = "yo@canopy.test"
PASSWORD = "secreto-123"


@pytest.fixture(autouse=True)
def db_schema():
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        db.add(User(email=EMAIL, password_hash=hash_password(PASSWORD)))
        db.commit()
    yield
    Base.metadata.drop_all(engine)


@pytest.fixture
def anon() -> TestClient:
    with TestClient(app) as client:
        yield client


@pytest.fixture
def client(anon: TestClient) -> TestClient:
    res = anon.post("/api/auth/login", json={"email": EMAIL, "password": PASSWORD})
    assert res.status_code == 200
    return anon
