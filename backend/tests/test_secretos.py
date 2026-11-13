import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, select

from app import main
from app.config import Settings
from app.db import SessionLocal
from app.main import app, bootstrap_admin, check_secret_key
from app.models import User


@pytest.mark.parametrize("key", ["", "cambia-esto", "cambia-esto-en-produccion", "x" * 31, "ñ" * 15])
def test_rechaza_secret_key_insegura(key):
    with pytest.raises(RuntimeError, match="SECRET_KEY"):
        check_secret_key(key)


def test_acepta_secret_key_larga():
    check_secret_key("x" * 32)


def test_no_arranca_sin_secret_key(monkeypatch):
    monkeypatch.setattr(main, "get_settings", lambda: Settings(secret_key=""))
    with pytest.raises(RuntimeError, match="SECRET_KEY"):
        with TestClient(app):
            pass


def _base_vacia(monkeypatch, password: str) -> None:
    with SessionLocal() as db:
        db.execute(delete(User))
        db.commit()
    monkeypatch.setattr(
        main, "get_settings", lambda: Settings(admin_email="Admin@Canopy.test", admin_password=password)
    )


@pytest.mark.parametrize("password", ["canopy-dev", "cambia-esta-clave", "corta-11ch"])
def test_rechaza_admin_password_inseguro(monkeypatch, password):
    _base_vacia(monkeypatch, password)
    with pytest.raises(RuntimeError, match="ADMIN_PASSWORD"):
        bootstrap_admin()


def test_crea_admin_con_password_valido(monkeypatch):
    _base_vacia(monkeypatch, "una-clave-larga-de-verdad")
    bootstrap_admin()
    with SessionLocal() as db:
        assert db.scalar(select(User.email)) == "admin@canopy.test"


def test_ignora_admin_password_si_ya_hay_usuarios(monkeypatch):
    # Bases ya inicializadas siguen arrancando aunque ADMIN_PASSWORD sea de ejemplo
    monkeypatch.setattr(main, "get_settings", lambda: Settings(admin_email="a@b.c", admin_password="canopy-dev"))
    bootstrap_admin()
