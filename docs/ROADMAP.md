# Canopy — Hoja de ruta (2026-11-06)

Generada a partir de un análisis completo del repo (backend, frontend, firmware/infra, calidad/docs).
Cada objetivo corresponde a un proyecto en Linear y cada ítem a un issue.

## Estado general

Canopy tiene una base sólida y bien cuidada. Las fases F0 a F3 están implementadas: bitácora, monitoreo de ambiente con TimescaleDB, MQTT, WebSocket en vivo, alertas con histéresis y bot de Telegram. El backend FastAPI está limpio, aísla bien los datos por dueño, tiene una ingesta robusta y 38 pruebas pytest sobre la lógica de dominio. El frontend React/Vite está pensado para el celular y es razonablemente accesible. El firmware comparte código entre el ESP32 y el Uno R4 WiFi, tiene un buffer NTP de unas 2 h, LWT y cumple el contrato de docs/MQTT.md. F4 está a medias: falta probar con sensores reales, verificar la reconexión WiFi con offline/online y, sobre todo, el primer despliegue con docker compose en el servidor Ubuntu, que nunca se hizo. En este PC no se puede retomar tal cual. backend/.venv apunta a C:\Python313, que no existe (solo hay Python 3.14), no existe frontend/node_modules y no hay Docker ni PlatformIO instalados. Por eso en esta revisión no se pudo correr pytest, lint, build ni compilar el firmware. No hay CI (no existe .github/), aunque F0 lo incluía, y las pruebas solo usan SQLite con create_all, sin tocar migraciones ni TimescaleDB. Antes de desplegar hay que resolver estas brechas de seguridad: SECRET_KEY con un valor por defecto público sin validar, una sola credencial MQTT compartida sin ACL y el portal del ESP32, que muestra esa clave ya escrita. También quedan pantallas del plan a medio terminar (bandas de rango, resumen de ambiente por espacio, archivados). F5 (CSV, respaldos, sensores de sustrato y tanque) y F6 (multiusuario, OTA, TLS) no tienen nada implementado. La documentación (PLAN.md, firmware/README.md, MQTT.md) tiene desajustes con el código.

## Riesgos principales

- Bypass total de autenticación: backend/app/config.py:11 define secret_key = "cambia-esto-en-produccion", .env.example propone "cambia-esto" y docker-compose.yml:44 pasa ${SECRET_KEY} sin :?. Nada valida la clave al arrancar, así que con un .env copiado cualquiera puede firmar un JWT válido. Lo verifiqué en el código.
- Credencial MQTT única y expuesta: el portal WiFiManager del ESP32 usa la clave fija "canopy-setup" (firmware/src/esp32/main.cpp:31) y muestra la clave MQTT ya escrita (main.cpp:69). Se abre en cada autoConnect fallido (main.cpp:80), por ejemplo tras un corte de luz. Esa clave es la misma del backend, en un broker sin acl_file ni TLS, con 1883 publicado en 0.0.0.0. Lo verifiqué en el código.
- Despliegue nunca probado: no hay CI, las pruebas solo usan SQLite (backend/tests/conftest.py:6,25) y nunca se ejecutaron las migraciones Alembic, la hypertable ni time_bucket. El docker compose tampoco se ha levantado en el servidor (PLAN.md:227, :257), así que los fallos solo aparecerían al desplegar.
- Entorno local roto: backend/.venv apunta a C:\Python313 inexistente, faltan frontend/node_modules, Docker y PlatformIO. Hoy no se puede ejecutar ni verificar nada del proyecto en esta máquina.
- Pérdida silenciosa de datos y avisos: backend/app/mqtt.py:65-67 atrapa cualquier excepción y paho confirma igual el QoS 1, así que si cae la DB se pierden lecturas. _send_loop de Telegram solo atrapa httpx.HTTPError (telegram.py:96-101) y el hilo puede morir en silencio. El hilo de jobs no tiene try/except en _loop.
- Sin respaldos: solo hay un pg_dump manual sin -T (README.md:47), no se respalda el volumen uploads (fotos) y no hay procedimiento de restauración para TimescaleDB. Un fallo de disco en el servidor borra todo el historial del cultivo.

## 1. Entorno de desarrollo y base de CI

Volver a dejar el proyecto ejecutable en este PC y agregar el CI mínimo que F0 prometía, para tener una red de seguridad antes de tocar F4. Es el requisito previo para verificar cualquier cambio posterior.

**Criterio de éxito:** En este PC corren `pytest` (38 en verde), `npm run lint && npm run build` y `pio run` de los 4 entornos. Hay un workflow en .github/workflows que ejecuta backend, frontend y firmware en cada push, y además un job que aplica `alembic upgrade head` sobre TimescaleDB.

### [urgente] Recrear backend/.venv con Python 3.13 y fijar la versión

_Etiquetas: infra, backend_

backend/.venv/pyvenv.cfg apunta a home = C:\Python313 (venv creado en otra máquina) y ese intérprete no existe: `py -0` solo muestra 3.14 y pydantic_core del venv es cp313. Recrearlo con 3.13, igual que backend/Dockerfile (python:3.13-slim), o usar uv con un archivo .python-version. Verificar con `pytest` que pasan las 38 pruebas (test_alertas 12, test_ambiente 13, test_bitacora 9, test_auth 4).

### [urgente] Instalar dependencias de frontend, Docker y PlatformIO

_Etiquetas: infra, frontend, firmware_

frontend/node_modules no existe (Node v24.22.0 sí está). Correr `npm ci`, `npm run lint` y `npm run build` y corregir lo que aparezca, porque el estado del build no está verificado. Instalar Docker Desktop (o Docker en WSL) para docker-compose.dev.yml e instalar PlatformIO Core para compilar los entornos esp32dev, esp32dev-demo, unor4wifi y unor4wifi-demo (firmware/platformio.ini:44-66).

### [alta] CI mínimo con GitHub Actions (backend, frontend y firmware)

_Etiquetas: infra, testing_

No existe .github/, aunque PLAN F0 pide un "CI mínimo" (docs/PLAN.md:208). Crear un workflow con: (1) pytest con Python 3.13; (2) `npm ci`, lint, `tsc -b` y build (agregar el script `typecheck` a frontend/package.json); (3) `pio run` de los 4 entornos, generando include/secrets.h desde secrets.example.h; (4) `docker compose build`.

### [alta] Probar migraciones y consultas contra Postgres/TimescaleDB

_Etiquetas: backend, testing, infra_

backend/tests/conftest.py:6,25 fuerza SQLite y usa Base.metadata.create_all, así que nunca se ejecutan las migraciones 0001-0003, ni create_hypertable/add_compression_policy (backend/alembic/versions/0002_ambiente.py:55-63), ni _series_postgres con time_bucket (backend/app/routers/environment.py:45-62, elegida en :104). Agregar un modo de pruebas con un servicio timescale/timescaledb-pg16 que ejecute `alembic upgrade head`, verifique que `alembic check` sale vacío y pruebe el borrado en cascada de dispositivos y espacios con chunks comprimidos.

### [media] Unificar la configuración de desarrollo (.env, launch.json, simulador)

_Etiquetas: infra, docs, mejora_

.claude/launch.json:9,15 fija credenciales de desarrollo que no coinciden con .env.example y corre uvicorn desde la raíz (--app-dir backend), así que config.py:6 lee el .env de la raíz. En cambio, el README (líneas 59-68) indica backend/.env. tools/simulator.py:56-57 trae `--password canopy-dev` por defecto en la línea de comandos. Elegir una sola ubicación para el .env, leer MQTT_PASSWORD del entorno en el simulador y, si conviene, agregar un script scripts/dev.ps1 que levante db y mosquitto, migre y arranque la API y la web.

### [baja] Configurar ruff para Python

_Etiquetas: backend, infra_

backend/requirements-dev.txt solo agrega pytest y no hay pyproject.toml ni ruff.toml, aunque el código usa `# noqa: E402/E731/F401` (conftest.py, environment.py:79, alembic/env.py:5). Agregar ruff con su configuración versionada y sumarlo al CI.


## 2. F4: Despliegue seguro en el servidor Ubuntu

Levantar por primera vez el docker compose completo en el servidor y cerrar las brechas de seguridad y operación que impiden dejarlo encendido sin vigilancia: clave de sesión, credenciales MQTT, puertos expuestos, healthchecks, logs y respaldos.

**Criterio de éxito:** El stack corre en el servidor con versiones de imagen fijas. El backend se niega a arrancar con una SECRET_KEY por defecto o corta. Cada nodo tiene su propia credencial MQTT limitada por ACL. La web y MQTT solo escuchan en la interfaz que corresponde (Tailscale/LAN). Todos los servicios tienen healthcheck y rotación de logs. Un `down && up` conserva los datos y las fotos, y hay un respaldo automático diario que ya se restauró al menos una vez.

### [urgente] Validar SECRET_KEY al arrancar y exigir variables obligatorias en compose

_Etiquetas: seguridad, backend, infra, bug_

Verificado: backend/app/config.py:11 define secret_key = "cambia-esto-en-produccion", .env.example:10 propone "cambia-esto" y docker-compose.yml:44 pasa ${SECRET_KEY} sin :? (queda vacía si falta). security.py solo verifica la firma, así que con la clave pública del repo se puede forjar un JWT {"sub":"1"}. Agregar un validador en Settings o en el lifespan (main.py:153-165) que rechace una clave vacía, los valores de ejemplo o menos de 32 bytes. Usar ${VAR:?falta VAR} para SECRET_KEY, POSTGRES_PASSWORD y MQTT_PASSWORD (con MQTT_PASSWORD vacía, mosquitto/entrypoint.sh:6 crea un usuario sin clave). Documentarlo en el README.

### [alta] Credenciales MQTT por nodo con ACL y usuario de backend separado

_Etiquetas: seguridad, infra, backend_

mosquitto/entrypoint.sh:6 crea un solo MQTT_USER que comparten el backend (docker-compose.yml:50-51), los nodos y el simulador, y mosquitto/config/mosquitto.conf no tiene acl_file. Con esa clave se puede leer canopy/#, publicar telemetría u 'offline' retenido de cualquier device_id y registrar nodos sin límite (ingest.py:154-161). PLAN.md:170,180,189 pide usuario por dispositivo y devices.token. Crear usuarios por nodo con `pattern write canopy/%u/#` y un usuario de backend propio, y gestionar el alta desde Ajustes.

### [alta] Portal del ESP32: no mostrar la clave MQTT ya escrita ni abrirse en cada fallo de WiFi

_Etiquetas: seguridad, firmware, bug_

Verificado: PORTAL_PASSWORD = "canopy-setup" está fijo y es público (firmware/src/esp32/main.cpp:31, también en firmware/README.md:20). El campo pPass viene ya rellenado con cfg.mqttPassword (main.cpp:69), y wm.autoConnect (main.cpp:80) abre el portal 5 min cada vez que el nodo no logra conectarse al WiFi al arrancar. Cualquiera cerca puede leer la clave del broker. Dejar el campo de la clave vacío (conservar la anterior si no se cambia), derivar la clave del portal de la MAC o imprimirla en una etiqueta, y abrir el portal solo con el botón BOOT.

### [alta] Ligar puertos a interfaces concretas (Docker se salta UFW)

_Etiquetas: seguridad, infra_

docker-compose.yml:32 ("1883:1883") y :63 ("${WEB_PORT:-8080}:80") publican en 0.0.0.0, y en Ubuntu Docker inserta reglas iptables antes que UFW. La web va por HTTP plano con COOKIE_SECURE=false por defecto (config.py:14). Publicar la web en 127.0.0.1 (si se usa `tailscale serve` con HTTPS) o en la IP de Tailscale, y MQTT solo en la IP LAN del servidor. Activar cookie_secure detrás de HTTPS.

### [media] Healthchecks para backend, mosquitto y web, y /api/health completo

_Etiquetas: infra, backend_

Solo db tiene healthcheck (docker-compose.yml:13-17). backend depende de mosquitto con service_started (l.41) y web de backend sin condición (l.60-61). Ampliar GET /api/health (backend/app/main.py:77) para revisar la DB, la conexión MQTT, el último ciclo de jobs y la cola de Telegram. Agregar healthchecks (python urllib, porque python:3.13-slim no trae curl; mosquitto_sub para el broker) y depends_on service_healthy.

### [media] Rotación de logs, límites de recursos y versiones de imagen fijas

_Etiquetas: infra_

Ningún servicio de docker-compose.yml declara logging, así que mosquitto (log_dest stdout) y el backend crecen sin límite en json-file. Agregar max-size/max-file y mem_limit. Fijar timescale/timescaledb:latest-pg16 (l.5) a una versión concreta, porque una actualización exige ALTER EXTENSION, y también eclipse-mosquitto:2, python:3.13-slim, node:22-alpine y caddy:2-alpine. Definir autosave_interval en mosquitto.conf (hoy 1800 s por defecto).

### [alta] Respaldos automáticos de la DB y de las fotos con restauración probada

_Etiquetas: infra, docs_

README.md:47 documenta `docker compose exec db pg_dump ... > respaldo.sql` sin -T: con TTY puede salir con CRLF y quedar corrupto. Tampoco cubre el volumen uploads ni explica la restauración con TimescaleDB. Crear un servicio o cron con `pg_dump -Fc` vía `exec -T` más un tar de uploads, con retención (7 diarios y 4 semanales) y copia fuera del servidor. Documentar timescaledb_pre_restore()/post_restore() y probar una restauración. Lo pide F5 (PLAN.md:97), pero hace falta antes de dejar el servidor con datos reales.

### [alta] Primer docker compose up en el servidor y verificación de F1

_Etiquetas: infra, docs_

Pendiente desde docs/PLAN.md:227 y :257. Levantar el stack con las mejoras anteriores, verificar que `down && up` conserva los datos y las fotos (verificación F1, PLAN.md:219), configurar HTTPS con tailscale serve y registrar el resultado en la sección Avance del PLAN. Exponer en compose y en .env.example las variables DEVICE_OFFLINE_AFTER_S, ALERT_SUSTAIN_S, JOBS_INTERVAL_S y LIGHTS_ON_LUX, que hoy no llegan al contenedor (docker-compose.yml:42-53, config.py:32-38).

### [baja] Cabeceras de seguridad en Caddy y proxy-headers en uvicorn

_Etiquetas: seguridad, infra_

frontend/Caddyfile no envía X-Content-Type-Options, frame-ancestors, Referrer-Policy ni CSP. backend/Dockerfile:20 usa --proxy-headers sin --forwarded-allow-ips, así que se registra la IP del contenedor web. Agregar las cabeceras y confiar en la red interna de Caddy.


## 3. F4: Nodo real confiable de punta a punta

Cerrar F4 con un nodo físico (ESP32 o Uno R4 WiFi) con sensores reales y una cadena de ingesta y alertas que no pierda lecturas ni avisos, ni deje estados fantasma.

**Criterio de éxito:** Un nodo real con SHT3x/SHT4x y BH1750 reporta cada 60 s durante al menos 48 h. Al cortar el WiFi el nodo pasa a offline y luego a online sin intervención. Un reinicio de Postgres no pierde lecturas QoS 1. Los hilos de Telegram y jobs sobreviven a errores. Mover o desasignar un nodo no deja alertas abiertas. La prueba con un bot real de Telegram queda registrada en el PLAN.

### [alta] No confirmar mensajes MQTT QoS 1 si falla la DB

_Etiquetas: backend, bug_

backend/app/mqtt.py:65-67 atrapa cualquier excepción (incluida OperationalError con Postgres caído) y solo la registra. paho envía el PUBACK al volver del callback, así que la lectura se pierde, al revés de lo que prometen docs/MQTT.md y PLAN.md. Usar manual_ack de paho 2.x y confirmar solo tras el commit, o reintentar con backoff. Agregar una prueba que simule la DB caída.

### [alta] Blindar los hilos de fondo de Telegram y jobs

_Etiquetas: backend, bug_

En backend/app/telegram.py, _send_loop (línea 77) solo captura httpx.HTTPError (línea 101). Un 429 con cuerpo no JSON hace que res.json() (línea 96) lance ValueError, y el hilo muere: bot.send() sigue encolando sin enviar nada. En backend/app/jobs.py, _loop (aprox. línea 342) no tiene try/except, y el rollback de alerts.py:364-370 no está protegido. Envolver cada iteración en un except Exception con log.exception y exponer el estado de los hilos en /api/health.

### [alta] Cerrar alertas al desasignar o mover un nodo de espacio

_Etiquetas: backend, bug_

backend/app/alerts.py:164 retorna si device.space_id es None antes de cerrar la alerta offline (líneas 169-172), y check_devices ignora los nodos sin espacio (líneas 242-244). Al desasignar desde Ajustes (devices.py:212-216) la alerta 'sin reportar' queda activa para siempre. Al mover un nodo, las alertas de rango del espacio anterior nunca se resuelven. Esto infla active_alerts (services.py:76-80), /estado y el resumen diario. Resolver esas alertas en update_device y delete_device, y agregar pruebas.

### [alta] Validar la configuración del portal del ESP32

_Etiquetas: firmware, backend, bug_

firmware/src/esp32/main.cpp:82-90 guarda deviceId, mqttPort, intervalSeconds y dhtPin con atoi/getValue sin validar. Con intervalo 0, la condición de main.cpp:224 se cumple siempre y el nodo publica cada ~10 ms. Un ID vacío o con '/' genera tópicos que el backend descarta en silencio (mqtt.py:34). Exigir un ID [a-z0-9-] de 1 a 64 caracteres (si no cumple, usar la MAC), un intervalo entre 5 y 3600, un puerto entre 1 y 65535 y un GPIO de DHT fuera de 6-11. Aplicar lo mismo en Config::load (config.cpp:27-28). Validar también el device_id en el backend (mqtt.py:36 lo corta a 64 caracteres sin avisar).

### [media] Watchdog, reconexión WiFi explícita y redetección de sensores en el ESP32

_Etiquetas: firmware, mejora_

Tras el arranque, el ESP32 solo depende de WiFi.setAutoReconnect(true) (esp32/main.cpp:187): no tiene task watchdog ni reinicio tras N min sin WiFi o MQTT. sensors::begin solo se llama en setup (esp32/main.cpp:199, unor4/main.cpp:230), así que un sensor que se suelta y vuelve no se recupera. firmware/README.md:55 promete espera creciente también para el WiFi. Agregar esp_task_wdt, reconexión con backoff, reinicio de seguridad y redetección de sensores tras varias lecturas vacías.

### [alta] Prueba de campo con sensores reales y criterio offline/online

_Etiquetas: firmware, testing_

Conseguir un cable USB de datos o un ESP32 que se detecte (PLAN.md:251), conectar SHT3x/SHT4x y BH1750 y verificar lecturas cada 60 s, la reconexión al cortar el WiFi y la transición offline/online (PLAN.md:222, :256). Documentar el resultado en el Avance del PLAN.

### [media] Probar Telegram con un bot real

_Etiquetas: backend, testing_

Pendiente en PLAN.md:243. Crear el bot con @BotFather y validar la vinculación, /estado, /resumen, el resumen diario y POST /api/notifications/test (backend/app/routers/alerts.py:134, sin prueba automatizada).

### [baja] Ajustes de sensores: rango del BH1750, SHT4x en 0x45 e isfinite en el payload

_Etiquetas: firmware, bug_

firmware/src/common/sensors.cpp:77 usa CONTINUOUS_HIGH_RES_MODE sin MTreg, que se satura cerca de 54 klx bajo LED o HPS: bajar MTreg o cambiar de modo. sensors.cpp:45 llama a sht4x.begin(wire) sin la dirección, así que un SHT4x en 0x45 no se detecta. firmware/src/common/payload.cpp:9 solo filtra NAN: usar isfinite() para no generar un JSON inválido con ±inf.

### [media] Documentar y usar rssi; corregir firmware/README.md

_Etiquetas: docs, firmware, backend_

payload.cpp:13 envía rssi, pero docs/MQTT.md:30-36 no lo documenta y el backend lo descarta. Agregarlo al contrato, guardarlo en Device y mostrarlo en Ajustes → Dispositivos. firmware/README.md:73 usa `pio run -e demo`, un entorno que no existe (debe ser esp32dev-demo o unor4wifi-demo). Tampoco documenta el Uno R4 WiFi (secrets.h, matriz LED en src/unor4/status_matrix.h) ni advierte que sin NTP las lecturas no entran al buffer (esp32/main.cpp:160-164).


## 4. Calidad: robustez de API, cobertura de pruebas y documentación

Eliminar los errores 500 evitables, cubrir con pruebas los endpoints y componentes que no tienen, limpiar efectos secundarios (fotos huérfanas, carreras) y sincronizar PLAN y README con lo implementado.

**Criterio de éxito:** Ningún PATCH con null ni datetime naive devuelve 500. Los ~15 endpoints sin cobertura y los módulos mqtt.py y jobs.py tienen pruebas. Borrar un espacio o una planta no deja archivos en uploads. PLAN.md, README.md y MQTT.md describen el estado real del código.

### [media] PATCH con null explícito provoca 500 por NOT NULL

_Etiquetas: backend, bug_

SpaceUpdate (backend/app/schemas.py:36-39) y PlantUpdate (schemas.py:94-98) aceptan `X | None = None`, y los routers aplican model_dump(exclude_unset=True) con setattr (spaces.py:154-155, plants.py:343-344). Un body {"name": null} o {"archived": null} asigna None a una columna NOT NULL y db.commit() lanza IntegrityError (500). Usar exclude_none o validadores que rechacen null.

### [baja] Normalizar datetimes a UTC en los esquemas de entrada

_Etiquetas: backend, bug_

StageChange.at acepta valores naive. change_plant_stage (plants.py:363-367) y change_space_stage (spaces.py:179) mezclan eventos naive y aware al ordenar por started_at, lo que lanza TypeError (500). El frontend envía la hora con Z, así que solo afecta a otros clientes. Usar AwareDatetime o un validador que asuma UTC en StageChange, WateringIn, ReservoirIn, PlantIn y el Form de notas.

### [media] Borrar fotos en disco al eliminar espacios, plantas o notas fallidas

_Etiquetas: backend, bug_

delete_space (backend/app/routers/spaces.py:160-163) y delete_plant (plants.py:349-352) borran notas y fotos por cascada en la DB, pero no los archivos de UPLOAD_DIR (solo lo hace delete_note, notes.py:94-98). create_note (notes.py:80) escribe fotos antes del commit y las deja huérfanas si una foto posterior falla. Además, readings.space_id tiene ON DELETE CASCADE (models.py:196): decidir si borrar un espacio debe eliminar su historial de sensores.

### [baja] Límites de imagen: DecompressionBombError y cantidad de fotos

_Etiquetas: backend, seguridad_

backend/app/routers/notes.py:42-43 decodifica la imagen completa y solo captura OSError/UnidentifiedImageError. Por encima de ~179 Mpx DecompressionBombError sale como 500, y entre 89 y 179 Mpx consume cientos de MB. Caddy permite 100 MB en /api/notes. Validar image.size antes de decodificar, capturar la excepción y limitar la cantidad de fotos por nota.

### [media] Ampliar la cobertura de pruebas del backend

_Etiquetas: testing, backend_

Sin pruebas: GET /api/alerts, POST /notifications/telegram/link y /notifications/test (routers/alerts.py:69,120,134), DELETE /devices/{pk}, GET /spaces/{id}/notes, GET/PATCH/DELETE /plants/{id}, GET y DELETE de riegos, DELETE /reservoir/{id}, PATCH/DELETE /spaces/{id} y los rangos 7d/30d/ciclo de /readings (solo se prueba 24h, test_ambiente.py:117). Agregar también pruebas del despacho de app/mqtt.py y de app/jobs.py.

### [baja] Carreras: aviso offline espurio y numeración de plantas duplicada

_Etiquetas: backend, bug_

check_devices (backend/app/alerts.py:238) puede notificar 'sin reportar' mientras el hilo MQTT procesa una lectura, lo que genera dos mensajes falsos: releer last_seen en la misma transacción. next_number = max+1 en spaces.py:195 no tiene bloqueo ni UniqueConstraint(space_id, number), y alert_rules no tiene unicidad (space_id, metric, stage) en la DB. Agregar las restricciones y una migración.

### [baja] Separar last_seen de lectura y de conexión

_Etiquetas: backend, mejora_

handle_status (backend/app/ingest.py:221) renueva last_seen con 'online', y _on_connect se vuelve a suscribir en cada reconexión (mqtt.py:29), así que el broker reenvía los 'online' retenidos. Un nodo aparece en línea sin enviar datos, cuando la documentación define offline como 'sin lecturas'. Separar last_reading_at de last_status_at.

### [baja] Alertas de rango oscilantes con varios nodos por espacio

_Etiquetas: backend, bug_

La alerta es por (espacio, métrica), pero se evalúa con cada lectura de cualquier nodo (backend/app/alerts.py:183, 199-225). Con un nodo dentro y otro fuera de rango, la alerta pendiente se crea y se borra sin parar. Evaluar sobre un agregado del espacio (último valor por nodo) o limitar a un nodo por espacio.

### [baja] Reducir consultas N+1 en espacios y actividad

_Etiquetas: backend, mejora_

plant_summary (backend/app/services.py:35) usa plant.waterings[0], lo que carga todos los riegos de cada planta. space_activity hace len(n.photos) por nota (spaces.py:264) y describe() hace db.get por alerta. Usar un subquery de max(at), selectinload y conteos agregados.

### [media] Sincronizar PLAN.md, README.md y MQTT.md con el código

_Etiquetas: docs_

docs/PLAN.md:171 dice compresión a 7 días y agregados continuos, pero 0002_ambiente.py:63 comprime a 14 días y no hay agregados. :152 y :199 mencionan aiomqtt y APScheduler, pero se usa paho-mqtt y un hilo propio (app/jobs.py). :226 dice 13 pruebas y hay 38. :257 todavía dice 'Después, F3'. README.md:3-5 presenta F2 y F3 como futuras. Actualizar todo esto y marcar el estado real de F4.


## 5. Frontend: completar pantallas del plan y estados de error

Terminar las pantallas que PLAN.md especifica y que quedaron a medias, y hacer que la UI distinga los errores de los estados vacíos, con accesibilidad en el celular, que es el dispositivo principal.

**Criterio de éxito:** Los espacios archivados y las plantas retiradas se pueden ver y restaurar. Las gráficas muestran bandas de rango. La lista de espacios muestra el ambiente en vivo. Un chunk faltante o un error de render muestra un mensaje con opción de recargar. Los fallos de la API no aparecen como «sin datos». El texto secundario cumple WCAG AA (≥4.5:1).

### [alta] Archivar un espacio lo deja inaccesible desde la UI

_Etiquetas: frontend, bug_

Verificado: frontend/src/pages/SpacePage.tsx:64 ejecuta api.updateSpace(spaceId, {archived: true}) sin confirmación. El backend excluye los archivados por defecto (backend/app/routers/spaces.py:30-40, include_archived=False), y ni api.spaces (frontend/src/lib/api.ts) ni ninguna pantalla los listan o desarchivan. El espacio y su historial solo quedan accesibles si se conoce la URL. Agregar confirmación, una sección «Archivados» en SpacesPage y la acción «Desarchivar».

### [media] Ver y reactivar plantas retiradas

_Etiquetas: frontend, backend, mejora_

«Retirar del espacio» (frontend/src/pages/PlantPage.tsx:53) pone active=false, y space_detail solo devuelve las plantas activas (backend/app/services.py:88). Agregar ?include_inactive en el backend y una lista de retiradas en SpacePage con la opción de reactivarlas.

### [alta] ErrorBoundary global y recarga ante chunks con hash antiguo

_Etiquetas: frontend, bug_

frontend/src/App.tsx:35 usa lazy()+Suspense sin error boundary ni errorElement. Tras un redeploy (Caddy cachea /assets como immutable), un import dinámico fallido o un error de render deja la pantalla en blanco. Agregar un ErrorBoundary con mensaje en español y botón «Recargar», y un reload automático (una sola vez) ante errores de chunk.

### [media] Bandas de rango en las gráficas de ambiente (pantalla 5)

_Etiquetas: frontend_

PLAN.md:187 pide bandas de rango. frontend/src/components/EnvironmentCharts.tsx no usa ReferenceArea/ReferenceLine y solo recibe series. Pasar environment.ranges (backend/app/routers/environment.py:41) y dibujar min/max por métrica, usando el rango vigente de VPD por etapa.

### [media] Resumen de ambiente en la lista de espacios (pantalla 2)

_Etiquetas: frontend, backend_

frontend/src/pages/SpacesPage.tsx:70 no muestra temperatura, HR, VPD ni el estado del sensor, y SpaceOut (backend/app/schemas.py:48-59) no trae la última lectura. Extender SpaceOut o crear /spaces/summary y actualizar las tarjetas con el evento reading de lib/live.ts.

### [media] Distinguir errores de estados vacíos y mostrar errores de borrado

_Etiquetas: frontend, bug_

SpacePage.tsx:138 muestra «Todavía no hay actividad» cuando /activity falla. EnvironmentCard (134-145) muestra «Conecta un sensor» cuando /environment falla. ActiveAlerts.tsx:12 devuelve null cuando hay error, y EnvironmentPage.tsx:26 ignora el error. En PlantPage.tsx:50 no se muestran los errores de deleteWatering y deleteNote. NotificationsSection.tsx:34 no muestra un spinner mientras carga. Usar ErrorText o Spinner.

### [media] Contraste WCAG AA y nombres accesibles

_Etiquetas: frontend, mejora_

frontend/src/index.css:22, --color-muted #8b8e86, da 3.05:1 sobre card y 2.90:1 sobre paper. --color-warn da 3.34:1 y forest-muted 4.29:1 con texto de 10-12 px. Oscurecerlos hasta ≥4.5:1. Agregar aria-labelledby al <dialog> de Sheet (components/ui.tsx:85), alt descriptivo a las fotos (PlantPage.tsx:183, 243) y role=img o texto sr-only a los puntos de estado (DevicesSection.tsx:34-37).

### [media] Comentario de riego legible en el celular y columna pH runoff

_Etiquetas: frontend, bug_

PlantPage.tsx:135 muestra la nota del riego solo con title, que no se ve en pantallas táctiles, y la tabla no muestra ph_runoff (línea 141), aunque el formulario lo captura. Mostrar la nota en una fila expandible o segunda línea, agregar pH in/out y considerar tarjetas en anchos menores a 640 px.

### [baja] Editar espacio y planta desde la UI

_Etiquetas: frontend, mejora_

Los PATCH existen en el backend, pero api.updateSpace solo se usa para archived y api.updatePlant solo para active. Agregar formularios para renombrar el espacio, cambiar el sistema y editar la variedad, el fenotipo y la fecha de inicio de la planta. Quitar stage de los tipos de entrada de update, porque el backend lo ignora (lib/api.ts:107, schemas.py:36-39, 94-98).

### [baja] Refresco completo al reconectar el WebSocket e invalidaciones finas

_Etiquetas: frontend, mejora_

frontend/src/lib/live.ts:58 solo invalida ['environment'] en onopen. Las alertas, la actividad, los dispositivos y las notificaciones perdidas no se refrescan, y un nodo reasignado no se quita de la caché del espacio anterior (líneas 37-43). useSave (components/forms.tsx:26) llama a invalidateQueries() sin filtro. Invalidar las claves faltantes al reconectar y usar claves específicas en las mutaciones.

### [baja] Pruebas de frontend con vitest y validación en el cliente

_Etiquetas: frontend, testing_

frontend/package.json no tiene un runner de pruebas. Agregar vitest y testing-library con pruebas de lib/format.ts, lib/api.ts y los formularios principales. Agregar min/max/step a los NumberInput según los límites del backend (EC 0-20, pH 0-14, recordatorio 1-720 h) y traducir los mensajes de Pydantic en detailMessage (lib/api.ts:32).


## 6. F5: Datos a largo plazo, exportación y sensores nuevos

Implementar los extras de F5: consultas eficientes para meses o años de datos, exportación CSV, vistas de historial que hoy no tienen UI y el diseño para sensores de sustrato y tanque.

**Criterio de éxito:** Existen agregados continuos por hora y día, que /readings usa para 7d, 30d y ciclo. Hay exportación CSV de riegos, tanque y lecturas desde la UI. Hay vistas del historial del tanque, notas del espacio y alertas resueltas. Hay un diseño aprobado (y migración) para sensores de sustrato y tanque, con el contrato MQTT ampliado.

### [media] Agregados continuos y política de compresión y retención

_Etiquetas: backend, infra_

PLAN.md:171 pide agregados continuos por hora y día, pero environment.py:45-62 calcula time_bucket sobre los datos crudos en cada request (unas 43 000 filas por nodo en 30d). Crear los continuous aggregates, usarlos en /readings y alinear la compresión (14 días en 0002_ambiente.py:63 contra los 7 del plan) y la retención.

### [media] Exportar CSV de lecturas, riegos y tanque

_Etiquetas: backend, frontend_

No hay exportación implementada. Agregar endpoints CSV por rango (lecturas, riegos, tanque) con aislamiento por owner_id, y botones en PlantPage y EnvironmentPage.

### [media] Vistas de historial: tanque, notas del espacio y alertas resueltas

_Etiquetas: frontend_

api.reservoir y api.deleteReservoir (frontend/src/lib/api.ts:135-140) no se usan. Las notas sin planta solo aparecen en la actividad (limit=8), sin las imágenes, y el historial de alertas resueltas no tiene pantalla. Crear esas vistas, un «ver más» en la actividad y enlaces de cada ítem a su planta.

### [media] Diseño para sensores de sustrato y tanque (pH, EC, DS18B20)

_Etiquetas: backend, firmware, docs_

readings tiene columnas fijas temp/rh/lux/vpd (backend/app/models.py:186-201), la ingesta valida solo esas (ingest.py:18) y el enum Metric (models.py:205) está acotado. Decidir entre nuevas columnas y una tabla de métricas genérica antes de escribir código, porque afecta a la hypertable comprimida. Luego ampliar docs/MQTT.md, la ingesta, las reglas, firmware/src/common/sensors.cpp y la UI.

### [baja] Generar los tipos del frontend desde OpenAPI

_Etiquetas: frontend, mejora_

frontend/src/lib/types.ts está escrito a mano y ya hay divergencias (updateSpace.stage, updatePlant.stage). Generar los tipos con openapi-typescript desde /openapi.json y tipar ActivityItem.data como unión discriminada, antes de que F5 agregue más esquemas.


## 7. F6: Producto multiusuario y endurecimiento

Preparar Canopy para usarse fuera de Tailscale o con varios usuarios: sesiones revocables, registro, alta segura de nodos, transporte cifrado, actualizaciones remotas del firmware y una app instalable.

**Criterio de éxito:** El login tiene rate limiting, las sesiones son revocables y se puede cambiar la contraseña. Los nodos se dan de alta con token y quedan ligados a su dueño. MQTT funciona con TLS. El firmware se actualiza por OTA. La app se instala como PWA. El WebSocket verifica Origin y revalida la sesión.

### [media] Endurecer autenticación: rate limit, revocación y cambio de contraseña

_Etiquetas: seguridad, backend_

backend/app/routers/auth.py:244-263: /auth/login no tiene límite de intentos y permite enumerar usuarios por tiempo (sin bcrypt si el email no existe, línea 247). logout solo borra la cookie, así que el JWT vive 30 días. No hay cambio de contraseña ni registro. Agregar rate limiting, token_version en users, un endpoint de cambio de contraseña y el flujo de registro.

### [baja] WebSocket: verificar Origin, consulta no bloqueante y revalidación

_Etiquetas: seguridad, backend_

backend/app/routers/environment.py:114-118 acepta /ws solo con la cookie, sin revisar Origin, lo que expone a cross-site WebSocket hijacking dentro del mismo sitio. user_from_token hace una consulta síncrona en la corrutina, y la sesión no se revalida tras logout o expiración.

### [media] Alta de nodos con token y propiedad explícita

_Etiquetas: seguridad, backend, frontend_

Los nodos sin dueño son visibles y reclamables por cualquier usuario (backend/app/routers/devices.py:184-199), y el modelo Device no tiene token (PLAN.md:170, :189). Implementar el alta con un token de un solo uso ligado al usuario, integrada con las credenciales MQTT por nodo.

### [baja] TLS en MQTT y OTA del firmware

_Etiquetas: firmware, infra, seguridad_

mosquitto/config/mosquitto.conf solo tiene el listener 1883 en texto plano. Agregar 8883 con TLS en el broker y en el firmware, y actualizaciones OTA (ArduinoOTA o HTTP OTA firmado) para no conectar los nodos por USB. Fijar la versión de platform = renesas-ra (platformio.ini:55) y de las librerías.

### [baja] PWA instalable

_Etiquetas: frontend, mejora_

Agregar manifest.webmanifest, íconos y, opcionalmente, un service worker solo para el shell, para instalar Canopy en el teléfono. window.open de Telegram dentro de onSuccess (frontend/src/components/NotificationsSection.tsx:21) se bloquea en iOS: abrir el enlace dentro del gesto del usuario.
