"""Simulador de un nodo ESP32 de Canopy.

Publica por MQTT lo mismo que publicará el firmware real (ver docs/MQTT.md):
  canopy/<device_id>/telemetry  {"ts": 1790000000, "temp": 24.2, "rh": 59.1, "lux": 42200, "fw": "sim"}
  canopy/<device_id>/status     online / offline (LWT)

Ejemplos:
  python tools/simulator.py                          # 1 lectura/min en vivo
  python tools/simulator.py --backfill 48 --interval 5
  python tools/simulator.py --backfill 48 --no-live   # solo historial
  python tools/simulator.py --spike temp=31          # fuerza un valor (para probar alertas en F3)

Requiere paho-mqtt (ya está en backend/requirements.txt).
"""

import argparse
import json
import math
import random
import time
from datetime import datetime, timedelta, timezone

import paho.mqtt.client as mqtt

LIGHTS_ON_HOUR = 6  # 18/6: luces de 06:00 a 24:00 (hora local)
LIGHTS_HOURS = 18
RAMP_MIN = 20  # transición gradual al prender/apagar


def light_factor(moment: datetime) -> float:
    """0 = luces apagadas, 1 = encendidas, con rampa de RAMP_MIN minutos."""
    local = moment.astimezone()
    minutes = (local.hour - LIGHTS_ON_HOUR) % 24 * 60 + local.minute
    on = LIGHTS_HOURS * 60
    if minutes < RAMP_MIN:
        return minutes / RAMP_MIN
    if minutes < on:
        return 1.0 if minutes < on - RAMP_MIN else (on - minutes) / RAMP_MIN
    return 0.0


def sample(moment: datetime, rng: random.Random) -> dict:
    light = light_factor(moment)
    # Deriva lenta durante el día para que las curvas no sean planas
    drift = math.sin(moment.timestamp() / 5400)
    temp = 20.8 + 4.0 * light + 0.5 * drift + rng.gauss(0, 0.12)
    rh = 67.0 - 9.0 * light - 1.5 * drift + rng.gauss(0, 0.6)
    lux = max(0.0, 42_000 * light + (rng.gauss(0, 600) if light else 0))
    return {"temp": round(temp, 1), "rh": round(rh, 1), "lux": round(lux)}


def main() -> None:
    parser = argparse.ArgumentParser(description="Simulador de nodo Canopy")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=1883)
    parser.add_argument("--user", default="canopy")
    parser.add_argument("--password", default="canopy-dev")
    parser.add_argument("--device-id", default="sim-01")
    parser.add_argument("--interval", type=float, default=60, help="segundos entre lecturas en vivo")
    parser.add_argument("--backfill", type=float, default=0, help="horas de historial a publicar al inicio")
    parser.add_argument(
        "--spike", action="append", default=[], metavar="CAMPO=VALOR",
        help="fija un valor en cada lectura, ej. temp=31 (repetible)",
    )
    parser.add_argument("--no-live", action="store_true", help="solo publica el historial y termina")
    parser.add_argument("--seed", type=int, default=None)
    args = parser.parse_args()

    spikes = {k: float(v) for k, v in (s.split("=", 1) for s in args.spike)}
    rng = random.Random(args.seed)
    base = f"canopy/{args.device_id}"

    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id=f"canopy-{args.device_id}")
    client.username_pw_set(args.user, args.password)
    # Si el simulador muere, el broker avisa "offline" (igual que el ESP32 real)
    client.will_set(f"{base}/status", "offline", qos=1, retain=True)
    client.connect(args.host, args.port, keepalive=30)
    client.loop_start()
    client.publish(f"{base}/status", "online", qos=1, retain=True).wait_for_publish()

    def publish(moment: datetime) -> dict:
        payload = {"ts": int(moment.timestamp()), **sample(moment, rng), **spikes, "fw": "sim"}
        client.publish(f"{base}/telemetry", json.dumps(payload), qos=1).wait_for_publish()
        return payload

    now = datetime.now(timezone.utc)
    if args.backfill:
        start = now - timedelta(hours=args.backfill)
        minutes = int(args.backfill * 60)
        print(f"Publicando {minutes} lecturas de historial…")
        for i in range(minutes):
            publish(start + timedelta(minutes=i))
        print("Historial listo.")
    if args.no_live:
        client.publish(f"{base}/status", "offline", qos=1, retain=True).wait_for_publish()
        client.disconnect()
        client.loop_stop()
        return

    print(f"Nodo simulado '{args.device_id}' publicando cada {args.interval:g} s (Ctrl+C para salir)")
    try:
        while True:
            p = publish(datetime.now(timezone.utc))
            print(f"{datetime.now():%H:%M:%S}  {p['temp']} °C  {p['rh']} %  {p['lux']} lx")
            time.sleep(args.interval)
    except KeyboardInterrupt:
        client.publish(f"{base}/status", "offline", qos=1, retain=True).wait_for_publish()
        client.disconnect()
        client.loop_stop()


if __name__ == "__main__":
    main()
