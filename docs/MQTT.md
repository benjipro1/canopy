# Contrato MQTT · nodos de Canopy

Lo que tiene que publicar un nodo (ESP32 o el simulador `tools/simulator.py`) para aparecer en el dashboard.

## Conexión

| | |
|---|---|
| Broker | IP del servidor (o de la PC en desarrollo), puerto `1883` |
| Usuario / contraseña | `MQTT_USER` / `MQTT_PASSWORD` del `.env` |
| Client ID | `canopy-<device_id>` |
| Keepalive | 30 s |
| Last Will | tópico `canopy/<device_id>/status`, payload `offline`, QoS 1, **retain** |

`device_id`: identificador único y estable del nodo, en minúsculas, sin `/` ni espacios, de hasta 64 caracteres.
Sugerencia: `esp32-` más los últimos 6 dígitos hex de la MAC, por ejemplo `esp32-a1b2c3`.

## Tópicos

### `canopy/<device_id>/status`: estado
- Al conectar: publicar `online` (QoS 1, retain).
- Si el nodo se cae, el broker publica `offline` por el Last Will.

### `canopy/<device_id>/telemetry`: lecturas, cada 60 s, QoS 1

```json
{ "ts": 1790305400, "temp": 24.2, "rh": 59.1, "lux": 42200, "fw": "0.1.0" }
```

| Campo | Tipo | Obligatorio | Notas |
|---|---|---|---|
| `ts` | int (epoch en s, UTC) o texto ISO 8601 | no | Hora de la medición (NTP). Si falta o es absurda, se usa la hora del servidor |
| `temp` | número, °C | * | Rango válido -40 a 85 |
| `rh` | número, % | * | Rango válido 0 a 100 |
| `lux` | número, lx | * | Rango válido 0 a 200 000 |
| `fw` | texto | no | Versión del firmware (se muestra en Ajustes) |

\* Debe venir al menos uno. Un campo ausente, `null` o fuera de rango se ignora; el resto de la lectura se guarda igual.
El **VPD lo calcula el servidor** (hoja ≈ 2 °C bajo el aire, configurable con `LEAF_TEMP_OFFSET`).

## Comportamiento del servidor

- **Nodo nuevo**: se registra al primer mensaje como "sin asignar". Aparece en *Ajustes → Dispositivos* para vincularlo a un espacio.
  Las lecturas anteriores a la vinculación se guardan sin espacio.
- **Reenvíos**: si un nodo reenvía una lectura con el mismo `ts` (por ejemplo, desde un buffer tras perder WiFi), se ignora el duplicado.
  Conviene que el firmware mande el `ts` real de cada medición.
- **Desconectado**: el nodo figura como desconectado si llega `offline` o si pasan más de 3 min sin lecturas (`DEVICE_OFFLINE_AFTER_S`).
- **Backend caído**: el broker encola las lecturas (sesión persistente, hasta 100 000) y el backend las procesa al volver.

## Probar sin hardware

```bash
backend/.venv/Scripts/python tools/simulator.py --backfill 48 --interval 10
```

Para ver los mensajes crudos:

```bash
docker compose exec mosquitto mosquitto_sub -u canopy -P <clave> -t 'canopy/#' -v
```
