# Canopy

Bitácora y monitoreo de cultivo indoor. Registra riegos (EC entrada, EC runoff, pH), notas con fotos,
el tanque de solución y las etapas de cada planta. Más adelante, un ESP32 llenará el ambiente del espacio
(temperatura, humedad, lux y VPD) y habrá alertas por Telegram.

El plan completo está en [docs/PLAN.md](docs/PLAN.md), los mockups en PDF en [docs/mockups/](docs/mockups/)
y su código original de Claude Design (de donde salen el ícono y las tipografías) en [docs/canopy-old/](docs/canopy-old/).

| Fase | Estado |
|---|---|
| F0 · Base (monorepo, Docker Compose) | ✅ |
| F1 · Bitácora manual | ✅ |
| F2 · Ambiente (MQTT, TimescaleDB, simulador) | ✅ |
| F3 · Alertas + Telegram | ✅ |
| F4 · Nodo real (ESP32 / Uno R4 WiFi) | 🟡 firmware listo, probado en demo; faltan sensores |

## Estructura

```
backend/     FastAPI + SQLAlchemy + Alembic (Python 3.13)
frontend/    React + Vite + TypeScript + Tailwind
mosquitto/   Broker MQTT (ESP32 y simulador)
tools/       simulator.py: nodo ESP32 simulado
firmware/    PlatformIO: ESP32 DevKit y Arduino Uno R4 WiFi (ver firmware/README.md)
docs/        Plan, contrato MQTT, mockups y diseño original
```

Ramas: `main` es lo desplegado y `develop` lo que está en desarrollo; ver [docs/FLUJO-GIT.md](docs/FLUJO-GIT.md).

## Desplegar en el servidor (Docker)

```bash
cp .env.example .env      # y cambia las claves
docker compose up -d --build
```

- `SECRET_KEY`, `POSTGRES_PASSWORD` y `MQTT_PASSWORD` son obligatorias: sin ellas `docker compose` se detiene con `falta VAR`.
- `SECRET_KEY` firma las sesiones. El backend no arranca si está vacía, si es un valor de ejemplo o si mide menos de 32 bytes.
  Genérala con `python -c "import secrets; print(secrets.token_urlsafe(48))"`.

- Dashboard: `http://<ip-o-nombre-tailscale>:8080` (puerto configurable con `WEB_PORT`).
- Entras con `ADMIN_EMAIL` / `ADMIN_PASSWORD`. El usuario se crea solo la primera vez, cuando la base está vacía; con una clave de ejemplo o de menos de 12 caracteres el backend no arranca.
- Las migraciones se aplican solas al arrancar el backend.
- Datos persistentes en volúmenes: `db-data` (Postgres), `uploads` (fotos) y `mosquitto-data`.
- HTTPS con Tailscale: `tailscale serve --bg 8080`, y en `.env` pon `COOKIE_SECURE=true`.
- Telegram: crea un bot con `@BotFather`, pon `TELEGRAM_BOT_TOKEN` en `.env` y vincula tu chat desde *Ajustes → Telegram*.
  Comandos del bot: `/estado` y `/resumen`.

### Respaldo rápido

```bash
docker compose exec db pg_dump -U canopy canopy > respaldo.sql
```

## Desarrollo local

**Base de datos y broker** en Docker (Postgres queda en `127.0.0.1:15432`):

```bash
cp .env.example .env
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d db mosquitto
```

**Backend** (Python 3.13, igual que la imagen de Docker; se instala con [uv](https://docs.astral.sh/uv/): `uv python install 3.13`). Sin `DATABASE_URL` usa SQLite, y sin `MQTT_HOST` no recibe sensores. En `backend/.env`:

```
DATABASE_URL=postgresql+psycopg://canopy:<POSTGRES_PASSWORD>@127.0.0.1:15432/canopy
MQTT_HOST=127.0.0.1
MQTT_USER=canopy
MQTT_PASSWORD=<MQTT_PASSWORD>
SECRET_KEY=solo-desarrollo-local-no-usar-en-produccion
ADMIN_EMAIL=admin@canopy.local
ADMIN_PASSWORD=canopy-dev-local
```

> En Windows usa `127.0.0.1`, no `localhost`: `localhost` intenta primero IPv6 y la conexión a Docker se queda colgada.

```bash
cd backend
uv venv --python 3.13 .venv                          # versión fijada en backend/.python-version
uv pip install --python .venv/Scripts/python.exe -r requirements-dev.txt   # Linux/macOS: .venv/bin/python
.venv/Scripts/alembic upgrade head
.venv/Scripts/uvicorn app.main:app --reload
```

**Frontend** (hace de proxy de `/api` hacia `localhost:8000`):

```bash
cd frontend
npm install
npm run dev
```

**Sensor simulado**. Aparece en *Ajustes → Dispositivos*; vincúlalo a un espacio:

```bash
backend/.venv/Scripts/python tools/simulator.py --backfill 48 --interval 10
```

El contrato que debe cumplir el ESP32 está en [docs/MQTT.md](docs/MQTT.md).

**Pruebas y verificaciones**

```bash
cd backend && .venv/Scripts/python -m pytest
cd frontend && npm run lint && npm run build
```

La documentación interactiva de la API está en `http://localhost:8000/api/docs`, y el esquema OpenAPI en `/api/openapi.json`
(también a través de Caddy en el servidor).

**Autenticación**: la web usa la cookie de sesión (`POST /api/auth/login`). Los clientes nativos piden un token con
`POST /api/auth/token` y lo envían como `Authorization: Bearer <token>`, también en el WebSocket `/api/ws`.

## Decisiones

- **Todo tiene `owner_id`**: hoy hay un solo usuario, pero el modelo ya soporta varios (fase de producto).
- **Etapas como eventos**: cada cambio de etapa es un registro con fecha, y "Día N" se calcula desde el más reciente.
  Se pueden registrar cambios con fecha pasada.
- **Fotos**: se reducen a un máximo de 2048 px y se guardan como JPEG **sin EXIF** (sin ubicación GPS).
- **Sesión**: cookie `httpOnly` con JWT (30 días). El acceso de red lo restringe Tailscale.
- **Lecturas**: hypertable de TimescaleDB, comprimida después de 14 días. Las gráficas usan promedios por intervalo (`time_bucket`).
- **Alertas sin ruido**: un valor debe estar fuera de rango 3 min seguidos para avisar, y otros 3 min dentro para cerrarse.
  El VPD solo se vigila con luces encendidas (lux ≥ 1000).
- **Telegram sin exponer nada**: el bot usa long polling, así que no necesita URL pública y funciona detrás de Tailscale.
- **Nada se pierde**: el backend tiene sesión persistente en el broker, y lo que llega mientras está caído se procesa al volver.
