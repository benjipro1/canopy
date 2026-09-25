# Firmware del nodo (ESP32)

Placa: **ESP32-WROOM-32** (DevKit, `esp32dev`). Publica temperatura, humedad y luz por MQTT según
[docs/MQTT.md](../docs/MQTT.md).

## Cargarlo

Requiere [PlatformIO Core](https://platformio.org/install/cli) y un cable USB **de datos**
(con un cable solo de carga la placa enciende, pero la PC no la detecta).

```bash
cd firmware
pio run -e demo -t upload     # modo demo: valores sintéticos, para probar sin sensores
pio run -t upload             # sensores reales
pio device monitor            # log por el puerto serie (115200 baudios)
```

## Configuración (primer arranque)

1. El ESP32 crea la red WiFi **`Canopy-XXXXXX`** (clave `canopy-setup`).
2. Conéctate desde el celular. Se abre el portal; si no, entra a `192.168.4.1`.
3. Elige tu WiFi e ingresa:
   - **IP del broker**: la IP en la red local del equipo donde corre Docker.
   - **Usuario y clave MQTT**: los de `MQTT_USER` / `MQTT_PASSWORD` del `.env`.
   - ID del nodo, intervalo y pin del DHT22 (opcionales).
4. Guarda. El nodo se conecta y aparece en *Ajustes → Dispositivos* para vincularlo a un espacio.

Para reconfigurarlo, **mantén BOOT 5 s**: el LED parpadea rápido, se borra la configuración y vuelve el portal.

Requisitos de la red: **2.4 GHz** y **WPA2-Personal** (clave simple). El ESP32 no usa 5 GHz ni WiFi empresarial,
y el broker tiene que ser accesible desde el nodo (algunas redes públicas aíslan los equipos entre sí).

## Sensores soportados (detección automática)

| Sensor | Mide | Conexión |
|---|---|---|
| SHT4x / SHT3x | temp + humedad | I²C: SDA → GPIO21, SCL → GPIO22, VCC → 3V3, GND |
| AHT20 | temp + humedad | I²C |
| BME280 | temp + humedad | I²C (el BMP280 no sirve: no mide humedad) |
| DHT22 | temp + humedad | DATA → GPIO4 (configurable) + resistencia de 10 kΩ a 3V3 |
| BH1750 | luz (lux) | I²C (puede compartir bus con el de clima) |

Si hay varios de clima, se usa el primero de la tabla. El log serie dice cuáles se detectaron.

## LED

| Patrón | Significado |
|---|---|
| destello corto | lectura publicada |
| 2 parpadeos | no pudo conectar al broker (reintenta solo) |
| 3 parpadeos rápidos | ningún sensor devolvió datos |

## Robustez

- Reconexión automática a WiFi y a MQTT, con espera creciente de 2 a 60 s.
- Hora por NTP. Sin conexión guarda hasta 2 h de lecturas con su hora real y las reenvía al volver.
- Last Will: si el nodo se cae, el broker publica `offline` y el dashboard lo muestra.
