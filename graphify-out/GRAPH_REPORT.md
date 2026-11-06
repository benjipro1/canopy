# Graph Report - Canopy  (2026-11-06)

## Corpus Check
- 100 files · ~50,843 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 14 file(s) not represented in the graph (top: (none) 8, .ini 2, .example 1)

## Summary
- 1019 nodes · 2717 edges · 60 communities (46 shown, 14 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 278 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2e3780c7`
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
- DeviceOut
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
- ui.tsx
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
- CLAUDE.md
- .claude/CLAUDE.md
- entrypoint.sh

## God Nodes (most connected - your core abstractions)
1. `User` - 73 edges
2. `utcnow()` - 47 edges
3. `get_settings()` - 35 edges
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
- `Modelo de datos (Postgres)` --references--> `alerts()`  [INFERRED]
  docs/PLAN.md → backend/tests/test_alertas.py
- `Modelo de datos (Postgres)` --references--> `readings()`  [INFERRED]
  docs/PLAN.md → backend/app/routers/environment.py
- `effective_ranges()` --uses--> `Space`  [INFERRED]
  backend/app/alerts.py → backend/app/models.py
- `_tz()` --uses--> `User`  [INFERRED]
  backend/app/alerts.py → backend/app/models.py

## Import Cycles
- None detected.

## Communities (60 total, 14 thin omitted)

### Community 0 - "app/alerts.py"
Cohesion: 0.07
Nodes (47): build_summary(), check_devices(), check_summaries(), check_watering(), classify(), describe(), _duration(), effective_ranges() (+39 more)

### Community 1 - "test_ambiente.py"
Cohesion: 0.06
Nodes (30): get_or_create_device(), handle_status(), handle_telemetry(), _number(), _timestamp(), Device, MqttBridge, _on_connect() (+22 more)

### Community 2 - "SpacePage.tsx"
Cohesion: 0.14
Nodes (45): ActiveAlerts(), ActivityTimeline(), describe(), ICONS, n(), TITLES, IconAlert(), IconArrowUpRight() (+37 more)

### Community 3 - "package.json"
Cohesion: 0.05
Nodes (48): dependencies, @fontsource/ibm-plex-mono@^5.3.0, @fontsource/ibm-plex-sans@^5.3.0, @fontsource-variable/fraunces@^5.3.0, react@^19.2.8, react-dom@^19.2.8, react-router@^7.18.4, recharts@^3.10.1 (+40 more)

### Community 4 - "get_settings"
Cohesion: 0.09
Nodes (18): include_object(), run_migrations_offline(), run_migrations_online(), get_settings(), Settings, get_db(), make_engine(), bootstrap_admin() (+10 more)

### Community 5 - "App.tsx"
Cohesion: 0.17
Nodes (26): App(), EnvironmentPage, PlantPage, queryClient, DeviceRow(), DevicesSection(), CanopyMark(), IconSend() (+18 more)

### Community 6 - "schemas.py"
Cohesion: 0.12
Nodes (29): Metric, ReservoirKind, Stage, SystemType, ActivityItem, AlertRuleIn, AlertRuleOut, AlertSettingsIn (+21 more)

### Community 7 - "api.ts"
Cohesion: 0.11
Nodes (29): ApiError, detailMessage(), PlantInput, request(), ReservoirInput, SpaceInput, StageInput, WateringInput (+21 more)

### Community 8 - "Canopy — Plan del proyecto (v2)"
Cohesion: 0.06
Nodes (29): `canopy/<device_id>/status`: estado, `canopy/<device_id>/telemetry`: lecturas, cada 60 s, QoS 1, Comportamiento del servidor, Conexión, Contrato MQTT · nodos de Canopy, Probar sin hardware, Tópicos, Arquitectura (+21 more)

### Community 9 - "User"
Cohesion: 0.15
Nodes (17): User, me(), change_plant_stage(), create_watering(), delete_plant(), delete_watering(), list_waterings(), read_plant() (+9 more)

### Community 10 - "spaces.py"
Cohesion: 0.22
Nodes (18): Plant, Space, StageEvent, change_space_stage(), create_plant(), create_space(), delete_space(), list_spaces() (+10 more)

### Community 11 - "sensors.cpp"
Cohesion: 0.10
Nodes (16): begin(), Bus, name, wire, Climate, Aht20, Bme280, Dht22 (+8 more)

### Community 12 - "models.py"
Cohesion: 0.13
Nodes (8): Base, UTCDateTime, Photo, ReservoirLog, Watering, anon(), client(), db_schema()

### Community 13 - "environment.py"
Cohesion: 0.14
Nodes (12): Reading, environment(), live(), pick_bucket(), readings(), _series_postgres(), _series_python(), EnvironmentOut (+4 more)

### Community 15 - "forms.tsx"
Cohesion: 0.30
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
Cohesion: 0.30
Nodes (11): jpeg_bytes(), make_plant(), make_space(), test_invalid_photo_rejected(), test_note_with_photo_and_activity(), test_plant_created_mid_stage(), test_reservoir_log(), test_space_stage_applies_to_plants() (+3 more)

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
Cohesion: 0.22
Nodes (12): AXIS_TICK, ChartTooltip(), dayTicks(), EnvironmentCharts(), MetricChart(), MetricKey, METRICS, Point (+4 more)

### Community 29 - "DeviceOut"
Cohesion: 0.24
Nodes (5): delete_device(), get_device(), list_devices(), update_device(), DeviceOut

### Community 30 - "components.jsx"
Cohesion: 0.17
Nodes (4): ACTIVITY, AMBIENT, I, PLANTS

### Community 31 - "EnvironmentCard.tsx"
Cohesion: 0.27
Nodes (11): DOT, EnvironmentCard(), Metric, withRange(), IconArrowRight(), IconClock(), compactLux(), thousands() (+3 more)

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

### Community 40 - "ui.tsx"
Cohesion: 0.39
Nodes (7): IconClose(), Chip(), RoundButton(), Sheet(), Textarea(), Variant, cx()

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

## Knowledge Gaps
- **20 isolated node(s):** `ts`, `m`, `items_`, `start_`, `count_` (+15 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 337 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Canopy — Plan del proyecto (v2)` connect `Canopy — Plan del proyecto (v2)` to `environment.py`?**
  _High betweenness centrality (0.306) - this node is a cross-community bridge._
- **Are the 52 inferred relationships involving `User` (e.g. with `build_summary()` and `check_summaries()`) actually correct?**
  _`User` has 52 INFERRED edges - model-reasoned connections that need verification._
- **What connects `ts`, `m`, `items_` to the rest of the system?**
  _20 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `app/alerts.py` be split into smaller, more focused modules?**
  _Cohesion score 0.06670584778136938 - nodes in this community are weakly interconnected._
- **Why does `Modelo de datos (Postgres)` connect `environment.py` to `Canopy — Plan del proyecto (v2)`, `app/alerts.py`?**
  _High betweenness centrality (0.296) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `SpacePage()` (e.g. with `IconDrop()` and `IconFlask()`) actually correct?**
  _`SpacePage()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `test_ambiente.py` be split into smaller, more focused modules?**
  _Cohesion score 0.06151062867480778 - nodes in this community are weakly interconnected._