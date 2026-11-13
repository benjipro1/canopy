from datetime import timedelta

import bcrypt
import jwt
from fastapi import Depends, HTTPException, Request, Security, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
from starlette.requests import HTTPConnection

from app.config import get_settings
from app.db import get_db, utcnow
from app.models import User

COOKIE_NAME = "canopy_session"
ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(password.encode(), password_hash.encode())


def create_session_token(user_id: int) -> str:
    settings = get_settings()
    payload = {"sub": str(user_id), "exp": utcnow() + timedelta(days=settings.session_days)}
    return jwt.encode(payload, settings.secret_key, algorithm=ALGORITHM)


def user_from_token(db: Session, token: str | None) -> User | None:
    if not token:
        return None
    try:
        payload = jwt.decode(token, get_settings().secret_key, algorithms=[ALGORITHM])
        return db.get(User, int(payload["sub"]))
    except (jwt.PyJWTError, KeyError, ValueError):
        return None


def connection_token(conn: HTTPConnection) -> str | None:
    """Token de `Authorization: Bearer` (app nativa) o, si no viene, la cookie de sesión (web)."""
    scheme, _, token = conn.headers.get("authorization", "").partition(" ")
    if scheme.lower() == "bearer" and token:
        return token
    return conn.cookies.get(COOKIE_NAME)


# Solo documenta el esquema Bearer en el OpenAPI; el token se lee en connection_token
bearer_scheme = HTTPBearer(auto_error=False)


def current_user(
    request: Request,
    db: Session = Depends(get_db),
    _: HTTPAuthorizationCredentials | None = Security(bearer_scheme),
) -> User:
    user = user_from_token(db, connection_token(request))
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "No autenticado")
    return user
