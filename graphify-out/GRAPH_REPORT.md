# Graph Report - Canopy  (2026-11-06)

## Corpus Check
- 102 files · ~56,220 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 15 file(s) not represented in the graph (top: (none) 9, .ini 2, .example 1)

## Summary
- 1092 nodes · 2794 edges · 72 communities (57 shown, 15 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 283 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bf953db8`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- app/alerts.py
- test_ambiente.py
- SpacePage.tsx
- package.json
- get_settings
- App.tsx
- schemas.py
- api.ts
- Canopy — Plan del proyecto (v2)
- User
- spaces.py
- sensors.cpp
- models.py
- environment.py
- telegram.py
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
- devices.py
- components.jsx
- EnvironmentCard.tsx
- sqlalchemy
- sections-tail.jsx
- AlertSettingsForm.tsx
- LiveHub
- Icon
- backend
- Measurement
- config.cpp
- DevicesSection.tsx
- db
- services
- mosquitto
- dashboard.jsx
- .oxlintrc.json
- healthcheck
- web
- services
- Canopy - Dashboard OLD/app.jsx
- Canopy - Landing OLD/app.jsx
- landing.jsx
- tsconfig.json
- routers/alerts.py
- .claude/CLAUDE.md
- entrypoint.sh
- security.py
- mqtt.py
- 5. Frontend: completar pantallas del plan y estados de error
- 4. Calidad: robustez de API, cobertura de pruebas y documentación
- 2. F4: Despliegue seguro en el servidor Ubuntu
- 3. F4: Nodo real confiable de punta a punta
- 1. Entorno de desarrollo y base de CI
- 6. F5: Datos a largo plazo, exportación y sensores nuevos
- 7. F6: Producto multiusuario y endurecimiento
- Canopy — Hoja de ruta (2026-11-06)
- live

## God Nodes (most connected - your core abstractions)
1. `User` - 73 edges
2. `utcnow()` - 47 edges
3. `get_settings()` - 35 edges
4. `SpacePage()` - 31 edges
5. `get_space()` - 26 edges
6. `PlantPage()` - 25 edges
7. `AlertStatus` - 24 edges
8. `Device` - 24 edges
9. `ErrorText()` - 23 edges
10. `Alert` - 21 edges

## Surprising Connections (you probably didn't know these)
- `Estructura` --references--> `main()`  [INFERRED]
  README.md → tools/simulator.py
- `Avance` --references--> `CanopyMark()`  [INFERRED]
  docs/PLAN.md → frontend/src/components/icons.tsx
- `Flujo de ramas` --references--> `main()`  [INFERRED]
  CLAUDE.md → tools/simulator.py
- `Ramas permanentes` --references--> `main()`  [INFERRED]
  docs/FLUJO-GIT.md → tools/simulator.py
- `Ramas de trabajo` --references--> `main()`  [INFERRED]
  docs/FLUJO-GIT.md → tools/simulator.py

## Import Cycles
- None detected.

## Communities (72 total, 15 thin omitted)

### Community 0 - "app/alerts.py"
Cohesion: 0.11
Nodes (33): build_summary(), check_devices(), check_summaries(), check_watering(), classify(), describe(), _duration(), effective_ranges() (+25 more)

### Community 1 - "test_ambiente.py"
Cohesion: 0.07
Nodes (34): get_or_create_device(), handle_status(), handle_telemetry(), _number(), _timestamp(), Device, leaf_vpd(), saturation_vapor_pressure() (+26 more)

### Community 2 - "SpacePage.tsx"
Cohesion: 0.15
Nodes (38): ActiveAlerts(), ActivityTimeline(), describe(), ICONS, n(), TITLES, IconAlert(), IconArrowUpRight() (+30 more)

### Community 3 - "package.json"
Cohesion: 0.05
Nodes (47): dependencies, @fontsource/ibm-plex-mono@^5.3.0, @fontsource/ibm-plex-sans@^5.3.0, @fontsource-variable/fraunces@^5.3.0, react@^19.2.8, react-dom@^19.2.8, react-router@^7.18.4, recharts@^3.10.1 (+39 more)

### Community 4 - "get_settings"
Cohesion: 0.07
Nodes (11): include_object(), run_migrations_offline(), run_migrations_online(), get_settings(), Settings, make_engine(), Jobs, bootstrap_admin() (+3 more)

### Community 5 - "App.tsx"
Cohesion: 0.17
Nodes (22): App(), EnvironmentPage, PlantPage, queryClient, CanopyMark(), Brand(), Layout(), Empty() (+14 more)

### Community 6 - "schemas.py"
Cohesion: 0.17
Nodes (19): Metric, ReservoirKind, Stage, SystemType, AlertRuleIn, AlertRuleOut, DeviceUpdate, Nutrient (+11 more)

### Community 7 - "api.ts"
Cohesion: 0.11
Nodes (31): detailMessage(), PlantInput, request(), ReservoirInput, SpaceInput, StageInput, WateringInput, ActivityItem (+23 more)

### Community 8 - "Canopy — Plan del proyecto (v2)"
Cohesion: 0.06
Nodes (29): `canopy/<device_id>/status`: estado, `canopy/<device_id>/telemetry`: lecturas, cada 60 s, QoS 1, Comportamiento del servidor, Conexión, Contrato MQTT · nodos de Canopy, Probar sin hardware, Tópicos, Arquitectura (+21 more)

### Community 9 - "User"
Cohesion: 0.26
Nodes (14): User, change_plant_stage(), create_watering(), delete_plant(), delete_watering(), list_waterings(), read_plant(), update_plant() (+6 more)

### Community 10 - "spaces.py"
Cohesion: 0.20
Nodes (20): Plant, Space, StageEvent, change_space_stage(), create_plant(), create_space(), delete_space(), list_spaces() (+12 more)

### Community 11 - "sensors.cpp"
Cohesion: 0.10
Nodes (16): begin(), Bus, name, wire, Climate, Aht20, Bme280, Dht22 (+8 more)

### Community 12 - "models.py"
Cohesion: 0.13
Nodes (7): Base, UTCDateTime, Photo, Watering, anon(), client(), db_schema()

### Community 13 - "environment.py"
Cohesion: 0.17
Nodes (10): Reading, environment(), pick_bucket(), readings(), _series_postgres(), _series_python(), EnvironmentOut, RangeOut (+2 more)

### Community 15 - "forms.tsx"
Cohesion: 0.31
Nodes (22): FormShell(), NoteForm(), PlantForm(), PlantSelect(), ReservoirForm(), SpaceForm(), StageForm(), StageSelect() (+14 more)

### Community 16 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+12 more)

### Community 17 - "notes.py"
Cohesion: 0.20
Nodes (9): Note, create_note(), delete_note(), list_notes(), note_out(), read_photo(), save_photo(), NoteOut (+1 more)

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
Cohesion: 0.15
Nodes (8): Pending, m, ts, PendingQueue, count_, items_, start_, telemetryJson()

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
Nodes (10): blink(), checkResetButton(), connectMqtt(), flushPending(), loop(), publish(), runWifiSetup(), sample() (+2 more)

### Community 28 - "EnvironmentCharts.tsx"
Cohesion: 0.27
Nodes (10): AXIS_TICK, ChartTooltip(), dayTicks(), EnvironmentCharts(), MetricChart(), MetricKey, METRICS, Point (+2 more)

### Community 29 - "devices.py"
Cohesion: 0.14
Nodes (9): get_db(), ReservoirLog, delete_device(), get_device(), update_device(), create_reservoir_log(), delete_reservoir_log(), list_reservoir_logs() (+1 more)

### Community 30 - "components.jsx"
Cohesion: 0.17
Nodes (4): ACTIVITY, AMBIENT, I, PLANTS

### Community 31 - "EnvironmentCard.tsx"
Cohesion: 0.16
Nodes (19): DOT, EnvironmentCard(), Metric, withRange(), IconArrowRight(), IconClock(), compactLux(), formatDate() (+11 more)

### Community 32 - "sqlalchemy"
Cohesion: 0.27
Nodes (4): owner(), upgrade(), upgrade(), upgrade()

### Community 33 - "sections-tail.jsx"
Cohesion: 0.29
Nodes (9): FinalCTA(), FinalForm(), FinalFormInner(), Footer(), FooterCol(), Hardware(), HardwareAtmosferica(), HardwareEditorial() (+1 more)

### Community 34 - "AlertSettingsForm.tsx"
Cohesion: 0.31
Nodes (9): AlertSettingsForm(), Editor(), GENERAL, key(), RangeRow(), SUGGESTED, toValues(), Values (+1 more)

### Community 36 - "Icon"
Cohesion: 0.25
Nodes (7): begin(), Icon, Error, NoSensor, Ok, Wifi, show()

### Community 37 - "backend"
Cohesion: 0.22
Nodes (9): build, depends_on, restart, volumes, condition, db, mosquitto, condition (+1 more)

### Community 38 - "Measurement"
Cohesion: 0.28
Nodes (8): demoMeasurement(), Measurement, lux, rh, temp, read(), measure(), measure()

### Community 40 - "DevicesSection.tsx"
Cohesion: 0.37
Nodes (11): DeviceRow(), DevicesSection(), IconSend(), IconTrash(), browserTimezone(), NotificationsSection(), Button(), Chip() (+3 more)

### Community 41 - "db"
Cohesion: 0.25
Nodes (8): environment, image, restart, volumes, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, db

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

### Community 48 - "healthcheck"
Cohesion: 0.40
Nodes (5): healthcheck, interval, retries, test, timeout

### Community 49 - "web"
Cohesion: 0.40
Nodes (5): web, build, depends_on, ports, restart

### Community 50 - "services"
Cohesion: 0.50
Nodes (3): ports, services, db

### Community 55 - "routers/alerts.py"
Cohesion: 0.14
Nodes (17): AlertRule, alert_out(), create_telegram_link(), list_alerts(), _notifications_out(), read_alert_settings(), read_notifications(), replace_alert_settings() (+9 more)

### Community 60 - "security.py"
Cohesion: 0.19
Nodes (9): login(), logout(), me(), LoginIn, create_session_token(), current_user(), hash_password(), user_from_token() (+1 more)

### Community 61 - "mqtt.py"
Cohesion: 0.20
Nodes (6): MqttBridge, _on_connect(), _on_message(), list_devices(), DeviceOut, ReadingOut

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

### Community 70 - "Canopy — Hoja de ruta (2026-11-06)"
Cohesion: 0.50
Nodes (3): Canopy — Hoja de ruta (2026-11-06), Estado general, Riesgos principales

## Knowledge Gaps
- **20 isolated node(s):** `name`, `wire`, `Aht20`, `Bme280`, `Dht22` (+15 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 394 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Canopy — Plan del proyecto (v2)` connect `Canopy — Plan del proyecto (v2)` to `environment.py`?**
  _High betweenness centrality (0.226) - this node is a cross-community bridge._
- **Are the 52 inferred relationships involving `User` (e.g. with `build_summary()` and `check_summaries()`) actually correct?**
  _`User` has 52 INFERRED edges - model-reasoned connections that need verification._
- **What connects `name`, `wire`, `Aht20` to the rest of the system?**
  _20 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `app/alerts.py` be split into smaller, more focused modules?**
  _Cohesion score 0.10974025974025974 - nodes in this community are weakly interconnected._
- **Why does `Modelo de datos (Postgres)` connect `environment.py` to `Canopy — Plan del proyecto (v2)`, `app/alerts.py`?**
  _High betweenness centrality (0.216) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `SpacePage()` (e.g. with `IconDrop()` and `IconFlask()`) actually correct?**
  _`SpacePage()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `test_ambiente.py` be split into smaller, more focused modules?**
  _Cohesion score 0.06779661016949153 - nodes in this community are weakly interconnected._