# Canopy — Plan del proyecto (v2)

## Contexto
Canopy es una **bitácora + monitoreo de cultivo indoor**. Hoy es para uso personal, dentro de una red privada con Tailscale,
pero la visión (según la landing) es convertirlo en producto más adelante.
Punto de partida: solo existen mockups (`Canopy - Dashboard.pdf`, `Canopy - Landing.pdf`); no hay hardware, firmware ni código.
Estrategia: **bitácora primero**. La app debe servir desde el día 1 con registro manual (riegos, EC, pH, notas, fotos),
y el ESP32 se conecta después para llenar el ambiente de forma automática. Es la misma idea de "Dos caminos" de la landing.

## Requisitos confirmados
| Tema | Decisión |
|---|---|
| Visión | Personal ahora → producto después (arquitectura preparada para multiusuario, sin construirlo aún) |
| Sistema de cultivo | Sustrato con runoff **y** hidroponía (el modelo soporta ambos) |
| Estructura | Varios **Espacios** (carpas) → varias **Plantas** (variedad, fenotipo, etapa) |
| Automático (ESP32) | Ambiente del espacio: temperatura, humedad, lux → VPD calculado |
| Manual | Riegos (EC entrada, EC runoff, pH), notas con fotos, registro del tanque (hidro), etapas con fechas |
| Futuro sensores | Sustrato (capacitivo) y quizá sondas de pH/EC en el tanque |
| Control / actuadores | No (fuera de alcance) |
| Acceso | Tailscale; ESP32 en la misma LAN que el servidor |
| Servidor | Ubuntu Server hoy, Proxmox después → todo en **Docker Compose** |
| Stack | FastAPI (Python) + PostgreSQL/TimescaleDB + Mosquitto (MQTT) + React (Vite + TS) |
| UI | Web responsive, mobile-first, usable también en escritorio; en español |
| Auth | Login simple (un usuario) |
| Alertas | En el dashboard + Telegram: fuera de rango, VPD por etapa, sensor offline, recordatorio de riego, resumen diario |
| Umbrales | Rangos mín/máx manuales por espacio y métrica (VPD con rango por etapa) |
| Frecuencia | 1 lectura/min, historial de meses/años |

## Arquitectura
```
[ESP32 + SHT3x/BH1750] --WiFi LAN · MQTT--> [Mosquitto]
                                                |
                          [Backend FastAPI] <---+
                           ├─ ingesta MQTT → TimescaleDB
                           ├─ REST API + WebSocket (tiempo real)
                           ├─ scheduler de alertas (APScheduler) → Telegram Bot API
                           └─ archivos (fotos) en volumen Docker
                                   ↑
             [Frontend React] ← navegador / celular vía Tailscale (Caddy sirve el build y hace proxy de /api)
```
Servicios en `docker-compose.yml`: `mosquitto`, `db` (timescale/timescaledb-pg16), `backend`, `web` (Caddy + build de React).
Volúmenes persistentes: datos de la DB, fotos y config de Mosquitto. Todo se configura con `.env`. Nada ligado a Tailscale,
así que migrar a Proxmox (VM o LXC con Docker) o a la nube es mover el compose.

## Modelo de datos (Postgres)
Todas las tablas "de dominio" llevan `owner_id` desde el inicio → multiusuario futuro sin migración dolorosa.
- `users` (id, email, password_hash, telegram_chat_id)
- `spaces` — espacio/carpa (nombre, tipo_sistema: sustrato|hidro, etapa_actual)
- `plants` (space_id, nombre/número, variedad, fenotipo "P-2", fecha_inicio, activa)
- `stage_events` (plant_id o space_id, etapa, fecha) → calcula "Vegetativa · Día 24"
- `waterings` (plant_id, fecha, volumen, ec_in, ec_runoff, ph_in, ph_runoff, nota)
- `notes` (plant_id|space_id, texto, fecha) + `photos` (note_id, ruta)
- `reservoir_logs` (space_id, tipo: cambio|ajuste|lectura, ec, ph, temp_agua, volumen, nutrientes jsonb)
- `devices` (space_id, device_id MQTT, nombre, last_seen, token)
- `readings` — **hypertable** (time, device_id, space_id, temp, rh, lux, vpd). Agregados continuos por hora y día, con compresión a partir de 7 días.
- `alert_rules` (space_id, métrica, min, max, etapa opcional, activa) y `alerts` (regla, valor, inicio, fin, notificada)
- La **actividad reciente** del mockup es una vista o UNION de riegos, notas, lecturas y alertas.

VPD: se calcula en el backend al ingerir (fórmula de Tetens con temperatura de hoja ≈ aire − 2 °C, configurable), no en el ESP32. Así se puede recalcular.

## Contrato MQTT
- `canopy/<device_id>/telemetry` → `{"ts":..., "temp":24.2, "rh":59.1, "lux":42200, "fw":"0.1.0"}` cada 60 s, QoS 1
- `canopy/<device_id>/status` → `online`/`offline` (retained + LWT)
- Usuario y contraseña por dispositivo en Mosquitto (sin acceso anónimo).

## Pantallas (v1)
1. **Login**
2. **Inicio / Espacios**: lista de carpas con un resumen del ambiente
3. **Espacio** (mockup): tarjeta de ambiente con estado "EN RANGO", plantas y actividad reciente
4. **Detalle de planta** ("VER"): etapa y día, historial de riegos, gráfica EC in/runoff/pH y notas con fotos
5. **Gráficas de ambiente**: temperatura, humedad, VPD y lux en 24 h / 7 d / ciclo, con bandas de rango
6. **Registrar**: formularios rápidos de riego, nota con foto, evento de tanque y cambio de etapa
7. **Configuración**: rangos de alerta, dispositivos ESP32 (alta con token), Telegram y recordatorios

Sistema visual tomado del mockup: fondo crema, tarjetas verde bosque oscuro, serif para títulos, monoespaciada para métricas y etiquetas en mayúsculas espaciadas.
Se implementa como tokens CSS con Tailwind. Gráficas: Recharts o visx.
**La landing queda fuera de la v1** (fase "producto").

## Estructura del repo (monorepo)
```
canopy/
  docker-compose.yml, .env.example, Caddyfile
  backend/   (FastAPI, SQLAlchemy 2 + Alembic, aiomqtt, APScheduler, pytest)
  frontend/  (Vite + React + TS, TanStack Query, React Router, Tailwind)
  firmware/  (PlatformIO, Arduino-ESP32)
  tools/simulator.py   (publica lecturas falsas por MQTT)
  mosquitto/config/
  docs/      (mockups, contrato MQTT, decisiones)
```

## Fases
**F0 · Base**: repo, docker compose (db, mosquitto, backend y web vacíos), CI mínimo y mockups en `docs/`.
**F1 · Bitácora (sin hardware)**: auth, CRUD de espacios, plantas y etapas, riegos, notas con fotos, tanque y pantallas 1–4 y 6. *Ya es usable.*
**F2 · Ambiente simulado**: ingesta MQTT, hypertable, VPD, simulador, tarjeta de ambiente en vivo (WebSocket) y pantalla 5.
**F3 · Alertas**: reglas por espacio y etapa, detector en la ingesta, offline (last_seen), recordatorio de riego, resumen diario, bot de Telegram y pantalla 7.
**F4 · Hardware ambiente**: comprar ESP32 DevKit + SHT31/SHT40 + BH1750. Firmware con WiFiManager, MQTT, LWT, reconexión y buffer corto. Reemplaza al simulador.
**F5 · Extras**: sensor capacitivo de sustrato, sondas de tanque (pH/EC/DS18B20), exportar CSV y backups automáticos de la DB.
**F6 · Producto (futuro)**: multiusuario real, landing + lista de espera, despliegue en la nube, WhatsApp y actuadores.

Lista de compra para F4 (se puede pedir ya y llega mientras se hace F1–F3): ESP32 DevKit V1, SHT31 (o SHT40), BH1750, protoboard, cables dupont, fuente USB 5V 2A y una caja ventilada. Opcional: SCD40 (CO₂).

## Verificación
- F1: crear espacio → planta → riego con foto → aparece en la actividad y en el detalle; `docker compose down && up` conserva los datos y las fotos.
- F2: `tools/simulator.py` publica → la tarjeta se actualiza en vivo, el VPD es correcto (test unitario con valores de referencia) y las gráficas muestran 24 h.
- F3: el simulador fuerza temp > máx → alerta en el dashboard y en Telegram; se detiene el simulador → alerta "offline" a los N min; resumen diario disparado manualmente.
- F4: el ESP32 real reporta cada 60 s; al desconectar WiFi se reconecta y marca offline/online.
- Backend con pytest (VPD, reglas de alerta, ingesta); frontend verificado en el navegador en ancho móvil y de escritorio.

## Avance
- **2026-09-23 · F0 + F1 listas.** Backend (13 pruebas) y frontend (pantallas 1–4 y 6) funcionando localmente.
  Falta levantar el `docker compose` en el servidor, porque Docker no estaba corriendo en la PC de desarrollo.
- Cambios respecto al plan: al crear una planta se indica **desde cuándo** está en su etapa actual, para que el "Día N" sea correcto
  con plantas que ya iban a mitad de ciclo. La app queda solo en modo claro, como los mockups.
- 2026-09-24 · Identidad del diseño original (`docs/canopy-old/`): el ícono de la copa (`CanopyMark`, también favicon) y las tipografías Fraunces + IBM Plex Sans + IBM Plex Mono.
- **2026-09-25 · F2 lista.** Probada de punta a punta en local con TimescaleDB y Mosquitto en Docker:
  - Ingesta MQTT, VPD (Tetens, hoja −2 °C), tarjeta en vivo por WebSocket, historial 24 h / 7 d / 30 d / etapa
    y vinculación de nodos en Ajustes. Contrato en `docs/MQTT.md`.
  - Nodos nuevos se autorregistran como "sin asignar".
  - El backend usa sesión MQTT persistente: con el backend caído no se pierden lecturas (probado con 2 880).
- **2026-09-25 · F3 lista.**
  - Rangos por espacio, con VPD por etapa y valores sugeridos. Alertas con histéresis de 3 min.
  - Sensor desconectado, recordatorio de riego y resumen diario por Telegram a la hora local.
  - Bot con `/estado` y `/resumen`, y vinculación por enlace `t.me/<bot>?start=<código>`.
  - Probado de punta a punta con el simulador: 31 °C sostenidos → alerta a los 3 min; vuelta a lo normal → cerrada a los 3 min;
    nodo apagado → "sin reportar"; reconexión → cerrada.
  - Decisión nueva: el VPD no se vigila con luces apagadas (la prueba mostró que avisaría todas las noches).
  - Pendiente: probar con un bot real (falta el token de @BotFather).
- **2026-09-25 · F4 en curso.**
  - Firmware PlatformIO para dos placas con código común (sensores, buffer, JSON):
    - **ESP32 DevKit**: portal WiFi para configurarlo.
    - **Arduino Uno R4 WiFi**: se configura en `secrets.h` y muestra el estado en la matriz de LEDs.
  - Detecta solos SHT4x, SHT3x, AHT20, BME280 y BH1750 (también en el conector Qwiic del R4); el DHT22 va por pin.
  - Probado en la red DUOC_IoT con el R4 en modo demo: WiFi → MQTT → backend → dashboard.
  - Hallazgos:
    - El ESP32 prestado no se detectó por USB (probable cable solo de carga).
    - El R4 y el ESP32 solo usan 2.4 GHz.
    - DUOC_IoT bloquea NTP, así que el arranque ya no espera la hora.
    - Windows reserva rangos de puertos altos al reiniciar: Postgres de desarrollo pasó a 15432.
    - Avast intercepta HTTPS: el backend (Telegram) y PlatformIO usan los certificados de Windows.
  - Falta: probar con sensores reales.
- Siguiente: sensores reales en el nodo y despliegue en el servidor. Prestan un ESP32; definir el firmware según los sensores que traiga. Después, F3 (alertas).
