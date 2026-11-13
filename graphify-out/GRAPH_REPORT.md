# Graph Report - canopy  (2026-11-13)

## Corpus Check
- 114 files · ~63,947 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 18 file(s) not represented in the graph (top: (none) 9, .ini 2, .resolved 2)

## Summary
- 1251 nodes · 3035 edges · 93 communities (78 shown, 15 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 291 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `aba4e264`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- app/alerts.py
- Device
- SpacePage.tsx
- package.json
- db.py
- ui.tsx
- PlantPage.tsx
- api.ts
- Canopy — Plan del proyecto (v2)
- User
- schemas.py
- sensors.cpp
- UTCDateTime
- ConnectionView
- TelegramBot
- forms.tsx
- compilerOptions
- notes.py
- compilerOptions
- Canopy - Dashboard OLD/tweaks-panel.jsx
- Canopy - Landing OLD/tweaks-panel.jsx
- test_bitacora.py
- sections.jsx
- Pending
- unor4/main.cpp
- environment
- design-canvas.jsx
- esp32/main.cpp
- EnvironmentCharts.tsx
- with
- components.jsx
- format.ts
- auth.py
- sections-tail.jsx
- AlertSettingsForm.tsx
- LiveHub
- Icon
- backend
- Measurement
- config.cpp
- DevicesSection.tsx
- db
- main.py
- services
- mosquitto
- dashboard.jsx
- .oxlintrc.json
- test_ambiente.py
- healthcheck
- web
- services
- sqlalchemy
- Canopy - Landing OLD/app.jsx
- landing.jsx
- tsconfig.json
- dependencies
- .claude/CLAUDE.md
- entrypoint.sh
- environment.py
- conftest.py
- 5. Frontend: completar pantallas del plan y estados de error
- 4. Calidad: robustez de API, cobertura de pruebas y documentación
- 2. F4: Despliegue seguro en el servidor Ubuntu
- 3. F4: Nodo real confiable de punta a punta
- 1. Entorno de desarrollo y base de CI
- 6. F5: Datos a largo plazo, exportación y sensores nuevos
- 7. F6: Producto multiusuario y endurecimiento
- jobs
- Canopy — Hoja de ruta (2026-11-06)
- WateringCharts.tsx
- migrations
- main
- env
- Canopy
- backend
- Firmware del nodo (ESP32)
- simulator.py
- Contrato MQTT · nodos de Canopy
- scripts
- firmware
- frontend
- True
- .client
- RecordingTransport
- CanopyAPITests.swift
- FlexibleISO8601DateTranscoder
- Status
- openapi-generator-config.yaml
- CLAUDE.md
- Package.swift
- update-openapi.sh

## God Nodes (most connected - your core abstractions)
1. `User` - 73 edges
2. `utcnow()` - 49 edges
3. `get_settings()` - 38 edges
4. `SpacePage()` - 31 edges
5. `get_space()` - 26 edges
6. `PlantPage()` - 25 edges
7. `Device` - 24 edges
8. `AlertStatus` - 24 edges
9. `ErrorText()` - 23 edges
10. `Space` - 21 edges

## Surprising Connections (you probably didn't know these)
- `Avance` --references--> `CanopyMark()`  [INFERRED]
  docs/PLAN.md → frontend/src/components/icons.tsx
- `Flujo de ramas` --references--> `main()`  [INFERRED]
  CLAUDE.md → tools/simulator.py
- `Estructura` --references--> `main()`  [INFERRED]
  README.md → tools/simulator.py
- `Protección de `main` (GitHub)` --references--> `main()`  [INFERRED]
  docs/FLUJO-GIT.md → tools/simulator.py
- `Publicar una versión` --references--> `main()`  [INFERRED]
  docs/FLUJO-GIT.md → tools/simulator.py

## Import Cycles
- None detected.

## Communities (93 total, 15 thin omitted)

### Community 0 - "app/alerts.py"
Cohesion: 0.08
Nodes (39): build_summary(), check_devices(), check_summaries(), check_watering(), classify(), describe(), _duration(), effective_ranges() (+31 more)

### Community 1 - "Device"
Cohesion: 0.14
Nodes (10): Device, MqttBridge, _on_connect(), _on_message(), delete_device(), get_device(), list_devices(), update_device() (+2 more)

### Community 2 - "SpacePage.tsx"
Cohesion: 0.21
Nodes (21): ActiveAlerts(), ActivityTimeline(), describe(), ICONS, n(), TITLES, IconAlert(), IconBack() (+13 more)

### Community 3 - "package.json"
Cohesion: 0.12
Nodes (23): devDependencies, oxlint@^1.81.0, tailwindcss@^4.3.3, @tailwindcss/vite@^4.3.3, @types/node@^24.13.3, @types/react@^19.2.18, @types/react-dom@^19.2.7, typescript@~6.0.2 (+15 more)

### Community 4 - "db.py"
Cohesion: 0.10
Nodes (4): include_object(), run_migrations_offline(), run_migrations_online(), make_engine()

### Community 5 - "ui.tsx"
Cohesion: 0.16
Nodes (23): App(), EnvironmentPage, PlantPage, queryClient, IconArrowUpRight(), IconClose(), BackLink(), Chip() (+15 more)

### Community 6 - "PlantPage.tsx"
Cohesion: 0.30
Nodes (16): PlantCard(), PlantHeading(), Reading(), WateringCharts(), dayOf(), formatDate(), num(), pad2() (+8 more)

### Community 7 - "api.ts"
Cohesion: 0.10
Nodes (32): ApiError, detailMessage(), PlantInput, request(), ReservoirInput, SpaceInput, StageInput, WateringInput (+24 more)

### Community 8 - "Canopy — Plan del proyecto (v2)"
Cohesion: 0.20
Nodes (10): Arquitectura, Avance, Canopy — Plan del proyecto (v2), Contexto, Contrato MQTT, Estructura del repo (monorepo), Fases, Pantallas (v1) (+2 more)

### Community 9 - "User"
Cohesion: 0.19
Nodes (11): alert_out(), create_telegram_link(), list_alerts(), _notifications_out(), read_alert_settings(), read_notifications(), replace_alert_settings(), send_test() (+3 more)

### Community 10 - "schemas.py"
Cohesion: 0.07
Nodes (60): Metric, Plant, ReservoirKind, Stage, StageEvent, SystemType, change_plant_stage(), create_watering() (+52 more)

### Community 11 - "sensors.cpp"
Cohesion: 0.10
Nodes (16): begin(), Bus, name, wire, Climate, Aht20, Bme280, Dht22 (+8 more)

### Community 13 - "ConnectionView"
Cohesion: 0.18
Nodes (6): CanopyApp, .body, ConnectionView, .body, .statusLabel, SwiftUI

### Community 15 - "forms.tsx"
Cohesion: 0.30
Nodes (22): FormShell(), NoteForm(), PlantForm(), PlantSelect(), ReservoirForm(), SpaceForm(), StageForm(), StageSelect() (+14 more)

### Community 16 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+12 more)

### Community 17 - "notes.py"
Cohesion: 0.12
Nodes (17): Base, AlertRule, Note, Photo, ReservoirLog, User, create_note(), delete_note() (+9 more)

### Community 18 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 19 - "Canopy - Dashboard OLD/tweaks-panel.jsx"
Cohesion: 0.21
Nodes (8): TweakColor(), TweakRadio(), TweakRow(), TweakSelect(), TweakSlider(), TweakText(), __TwkCheck(), __twkIsLight()

### Community 20 - "Canopy - Landing OLD/tweaks-panel.jsx"
Cohesion: 0.21
Nodes (8): TweakColor(), TweakRadio(), TweakRow(), TweakSelect(), TweakSlider(), TweakText(), __TwkCheck(), __twkIsLight()

### Community 21 - "test_bitacora.py"
Cohesion: 0.27
Nodes (12): jpeg_bytes(), make_plant(), make_space(), test_invalid_photo_rejected(), test_note_with_photo_and_activity(), test_other_owner_cannot_access(), test_plant_created_mid_stage(), test_reservoir_log() (+4 more)

### Community 22 - "sections.jsx"
Cohesion: 0.26
Nodes (12): Hero(), HeroVisualAtmosferica(), HeroVisualEditorial(), HeroVisualProducto(), HowItWorks(), PlantControl(), Problem(), Rule() (+4 more)

### Community 23 - "Pending"
Cohesion: 0.13
Nodes (9): Pending, m, ts, PendingQueue, count_, items_, start_, telemetryJson() (+1 more)

### Community 24 - "unor4/main.cpp"
Cohesion: 0.30
Nodes (11): connectMqtt(), connectWifi(), diagnoseWifi(), flashLed(), flushPending(), loop(), now(), publish() (+3 more)

### Community 25 - "environment"
Cohesion: 0.17
Nodes (13): environment, ADMIN_EMAIL, ADMIN_PASSWORD, COOKIE_SECURE, DATABASE_URL, LEAF_TEMP_OFFSET, MQTT_HOST, MQTT_PASSWORD (+5 more)

### Community 26 - "design-canvas.jsx"
Cohesion: 0.26
Nodes (10): DC, DCArtboardFrame(), DCCtx, DCEditable(), dcExport(), dcFlatten(), DCFocusOverlay(), DCSection() (+2 more)

### Community 27 - "esp32/main.cpp"
Cohesion: 0.32
Nodes (9): blink(), checkResetButton(), connectMqtt(), flushPending(), loop(), runWifiSetup(), sample(), setup() (+1 more)

### Community 28 - "EnvironmentCharts.tsx"
Cohesion: 0.27
Nodes (11): AXIS_TICK, ChartTooltip(), dayTicks(), EnvironmentCharts(), MetricChart(), MetricKey, METRICS, Point (+3 more)

### Community 29 - "with"
Cohesion: 0.18
Nodes (17): steps, steps, steps, steps, steps, name, run, uses (+9 more)

### Community 30 - "components.jsx"
Cohesion: 0.23
Nodes (12): App(), STATE_LABELS, TWEAK_DEFAULTS, ACTIVITY, AMBIENT, EmptyAmbient(), EmptyPlants(), Header() (+4 more)

### Community 31 - "format.ts"
Cohesion: 0.27
Nodes (11): DOT, EnvironmentCard(), Metric, withRange(), IconArrowRight(), IconClock(), compactLux(), thousands() (+3 more)

### Community 32 - "auth.py"
Cohesion: 0.22
Nodes (10): get_settings(), Settings, authenticate(), login(), logout(), me(), token(), LoginIn (+2 more)

### Community 33 - "sections-tail.jsx"
Cohesion: 0.29
Nodes (9): FinalCTA(), FinalForm(), FinalFormInner(), Footer(), FooterCol(), Hardware(), HardwareAtmosferica(), HardwareEditorial() (+1 more)

### Community 34 - "AlertSettingsForm.tsx"
Cohesion: 0.36
Nodes (9): AlertSettingsForm(), Editor(), GENERAL, key(), RangeRow(), SUGGESTED, toValues(), Values (+1 more)

### Community 36 - "Icon"
Cohesion: 0.25
Nodes (7): begin(), Icon, Error, NoSensor, Ok, Wifi, show()

### Community 37 - "backend"
Cohesion: 0.22
Nodes (9): build, depends_on, restart, volumes, condition, db, mosquitto, condition (+1 more)

### Community 38 - "Measurement"
Cohesion: 0.20
Nodes (8): demoMeasurement(), Measurement, lux, rh, temp, read(), measure(), measure()

### Community 40 - "DevicesSection.tsx"
Cohesion: 0.24
Nodes (17): DeviceRow(), DevicesSection(), CanopyMark(), IconSend(), IconTrash(), Brand(), Layout(), browserTimezone() (+9 more)

### Community 41 - "db"
Cohesion: 0.25
Nodes (8): environment, image, restart, volumes, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, db

### Community 42 - "main.py"
Cohesion: 0.19
Nodes (4): bootstrap_admin(), health(), lifespan(), telegram_command()

### Community 43 - "services"
Cohesion: 0.29
Nodes (6): name, services, volumes, db-data, mosquitto-data, uploads

### Community 44 - "mosquitto"
Cohesion: 0.33
Nodes (6): entrypoint, image, ports, restart, volumes, mosquitto

### Community 45 - "dashboard.jsx"
Cohesion: 0.67
Nodes (5): CanopyDashboard(), MiniSparkline(), PlantRow(), useDrift(), VarPill()

### Community 46 - ".oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 47 - "test_ambiente.py"
Cohesion: 0.08
Nodes (25): get_or_create_device(), handle_status(), handle_telemetry(), _number(), _timestamp(), leaf_vpd(), saturation_vapor_pressure(), claim() (+17 more)

### Community 48 - "healthcheck"
Cohesion: 0.40
Nodes (5): healthcheck, interval, retries, test, timeout

### Community 49 - "web"
Cohesion: 0.40
Nodes (5): web, build, depends_on, ports, restart

### Community 50 - "services"
Cohesion: 0.50
Nodes (3): ports, services, db

### Community 51 - "sqlalchemy"
Cohesion: 0.27
Nodes (4): owner(), upgrade(), upgrade(), upgrade()

### Community 55 - "dependencies"
Cohesion: 0.17
Nodes (12): dependencies, @fontsource/ibm-plex-mono@^5.3.0, @fontsource/ibm-plex-sans@^5.3.0, @fontsource-variable/fraunces@^5.3.0, react@^19.2.8, react-dom@^19.2.8, react-router@^7.18.4, @tanstack/react-query@^5.103.2 (+4 more)

### Community 60 - "environment.py"
Cohesion: 0.15
Nodes (9): Reading, environment(), live(), _series_postgres(), _series_python(), RangeOut, connection_token(), current_user() (+1 more)

### Community 61 - "conftest.py"
Cohesion: 0.17
Nodes (6): get_db(), hash_password(), verify_password(), anon(), client(), db_schema()

### Community 62 - "5. Frontend: completar pantallas del plan y estados de error"
Cohesion: 0.17
Nodes (12): 5. Frontend: completar pantallas del plan y estados de error, [alta] Archivar un espacio lo deja inaccesible desde la UI, [alta] ErrorBoundary global y recarga ante chunks con hash antiguo, [baja] Editar espacio y planta desde la UI, [baja] Pruebas de frontend con vitest y validación en el cliente, [baja] Refresco completo al reconectar el WebSocket e invalidaciones finas, [media] Bandas de rango en las gráficas de ambiente (pantalla 5), [media] Comentario de riego legible en el celular y columna pH runoff (+4 more)

### Community 63 - "4. Calidad: robustez de API, cobertura de pruebas y documentación"
Cohesion: 0.18
Nodes (11): 4. Calidad: robustez de API, cobertura de pruebas y documentación, [baja] Alertas de rango oscilantes con varios nodos por espacio, [baja] Carreras: aviso offline espurio y numeración de plantas duplicada, [baja] Límites de imagen: DecompressionBombError y cantidad de fotos, [baja] Normalizar datetimes a UTC en los esquemas de entrada, [baja] Reducir consultas N+1 en espacios y actividad, [baja] Separar last_seen de lectura y de conexión, [media] Ampliar la cobertura de pruebas del backend (+3 more)

### Community 64 - "2. F4: Despliegue seguro en el servidor Ubuntu"
Cohesion: 0.20
Nodes (10): 2. F4: Despliegue seguro en el servidor Ubuntu, [alta] Credenciales MQTT por nodo con ACL y usuario de backend separado, [alta] Ligar puertos a interfaces concretas (Docker se salta UFW), [alta] Portal del ESP32: no mostrar la clave MQTT ya escrita ni abrirse en cada fallo de WiFi, [alta] Primer docker compose up en el servidor y verificación de F1, [alta] Respaldos automáticos de la DB y de las fotos con restauración probada, [baja] Cabeceras de seguridad en Caddy y proxy-headers en uvicorn, [media] Healthchecks para backend, mosquitto y web, y /api/health completo (+2 more)

### Community 65 - "3. F4: Nodo real confiable de punta a punta"
Cohesion: 0.20
Nodes (10): 3. F4: Nodo real confiable de punta a punta, [alta] Blindar los hilos de fondo de Telegram y jobs, [alta] Cerrar alertas al desasignar o mover un nodo de espacio, [alta] No confirmar mensajes MQTT QoS 1 si falla la DB, [alta] Prueba de campo con sensores reales y criterio offline/online, [alta] Validar la configuración del portal del ESP32, [baja] Ajustes de sensores: rango del BH1750, SHT4x en 0x45 e isfinite en el payload, [media] Documentar y usar rssi; corregir firmware/README.md (+2 more)

### Community 66 - "1. Entorno de desarrollo y base de CI"
Cohesion: 0.29
Nodes (7): 1. Entorno de desarrollo y base de CI, [alta] CI mínimo con GitHub Actions (backend, frontend y firmware), [alta] Probar migraciones y consultas contra Postgres/TimescaleDB, [baja] Configurar ruff para Python, [media] Unificar la configuración de desarrollo (.env, launch.json, simulador), [urgente] Instalar dependencias de frontend, Docker y PlatformIO, [urgente] Recrear backend/.venv con Python 3.13 y fijar la versión

### Community 67 - "6. F5: Datos a largo plazo, exportación y sensores nuevos"
Cohesion: 0.33
Nodes (6): 6. F5: Datos a largo plazo, exportación y sensores nuevos, [baja] Generar los tipos del frontend desde OpenAPI, [media] Agregados continuos y política de compresión y retención, [media] Diseño para sensores de sustrato y tanque (pH, EC, DS18B20), [media] Exportar CSV de lecturas, riegos y tanque, [media] Vistas de historial: tanque, notas del espacio y alertas resueltas

### Community 68 - "7. F6: Producto multiusuario y endurecimiento"
Cohesion: 0.33
Nodes (6): 7. F6: Producto multiusuario y endurecimiento, [baja] PWA instalable, [baja] TLS en MQTT y OTA del firmware, [baja] WebSocket: verificar Origin, consulta no bloqueante y revalidación, [media] Alta de nodos con token y propiedad explícita, [media] Endurecer autenticación: rate limit, revocación y cambio de contraseña

### Community 69 - "jobs"
Cohesion: 0.17
Nodes (11): concurrency, cancel-in-progress, group, name, runs-on, timeout-minutes, jobs, docker (+3 more)

### Community 70 - "Canopy — Hoja de ruta (2026-11-06)"
Cohesion: 0.50
Nodes (3): Canopy — Hoja de ruta (2026-11-06), Estado general, Riesgos principales

### Community 71 - "WateringCharts.tsx"
Cohesion: 0.28
Nodes (7): recharts@^3.10.1, ChartTooltip(), Legend(), MiniChart(), Point, SERIES, recharts

### Community 72 - "migrations"
Cohesion: 0.18
Nodes (11): image, options, ports, DATABASE_URL, migrations, env, name, runs-on (+3 more)

### Community 73 - "main"
Cohesion: 0.31
Nodes (7): Flujo de ramas, Mensajes de commit, Protección de `main` (GitHub), Publicar una versión, Ramas de trabajo, Ramas permanentes, main()

### Community 74 - "env"
Cohesion: 0.24
Nodes (10): env, env, ADMIN_EMAIL, ADMIN_PASSWORD, MQTT_PASSWORD, MQTT_USER, POSTGRES_DB, POSTGRES_PASSWORD (+2 more)

### Community 75 - "Canopy"
Cohesion: 0.20
Nodes (7): App de iPhone (macOS), Canopy, Decisiones, Desarrollo local, Desplegar en el servidor (Docker), Estructura, Respaldo rápido

### Community 76 - "backend"
Cohesion: 0.22
Nodes (9): defaults, name, runs-on, timeout-minutes, run, defaults, backend, defaults (+1 more)

### Community 77 - "Firmware del nodo (ESP32)"
Cohesion: 0.25
Nodes (6): Cargarlo, Configuración (primer arranque), Firmware del nodo (ESP32), LED, Robustez, Sensores soportados (detección automática)

### Community 78 - "simulator.py"
Cohesion: 0.33
Nodes (3): light_factor(), publish(), sample()

### Community 79 - "Contrato MQTT · nodos de Canopy"
Cohesion: 0.29
Nodes (7): `canopy/<device_id>/status`: estado, `canopy/<device_id>/telemetry`: lecturas, cada 60 s, QoS 1, Comportamiento del servidor, Conexión, Contrato MQTT · nodos de Canopy, Probar sin hardware, Tópicos

### Community 80 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, build, dev, lint, preview, typecheck

### Community 81 - "firmware"
Cohesion: 0.33
Nodes (6): PLATFORMIO_VERSION, env, name, runs-on, timeout-minutes, firmware

### Community 82 - "frontend"
Cohesion: 0.40
Nodes (5): defaults, name, runs-on, timeout-minutes, frontend

### Community 83 - "True"
Cohesion: 0.50
Nodes (4): branches, True, push, workflow_dispatch

### Community 85 - "RecordingTransport"
Cohesion: 0.20
Nodes (3): decodesBackendDates(), RecordingTransport, sendsBearerTokenWhenLoggedIn()

### Community 86 - "CanopyAPITests.swift"
Cohesion: 0.27
Nodes (7): CanopyAPI, Foundation, HTTPTypes, CanopyAPI, OpenAPIRuntime, OpenAPIURLSession, Testing

### Community 87 - "FlexibleISO8601DateTranscoder"
Cohesion: 0.33
Nodes (3): FlexibleISO8601DateTranscoder, encodedDatesRoundTrip(), rejectsGarbageDates()

### Community 88 - "Status"
Cohesion: 0.29
Nodes (5): Status, checking, failed, idle, ok

### Community 89 - "openapi-generator-config.yaml"
Cohesion: 0.50
Nodes (3): accessModifier, generate, namingStrategy

## Knowledge Gaps
- **29 isolated node(s):** `ts`, `m`, `items_`, `start_`, `count_` (+24 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 460 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Canopy — Plan del proyecto (v2)` connect `Canopy — Plan del proyecto (v2)` to `app/alerts.py`, `Canopy`?**
  _High betweenness centrality (0.223) - this node is a cross-community bridge._
- **Are the 52 inferred relationships involving `User` (e.g. with `build_summary()` and `check_summaries()`) actually correct?**
  _`User` has 52 INFERRED edges - model-reasoned connections that need verification._
- **What connects `ts`, `m`, `items_` to the rest of the system?**
  _29 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `app/alerts.py` be split into smaller, more focused modules?**
  _Cohesion score 0.08074534161490683 - nodes in this community are weakly interconnected._
- **Why does `Modelo de datos (Postgres)` connect `app/alerts.py` to `Canopy — Plan del proyecto (v2)`?**
  _High betweenness centrality (0.207) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `SpacePage()` (e.g. with `IconDrop()` and `IconFlask()`) actually correct?**
  _`SpacePage()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `Device` be split into smaller, more focused modules?**
  _Cohesion score 0.13538461538461538 - nodes in this community are weakly interconnected._