"""Puente MQTT → base de datos → navegadores.

Usa el hilo propio de paho-mqtt (funciona igual en Linux y en Windows). La escritura a la base es
síncrona, así que se hace directo en ese hilo; los eventos en vivo se pasan al event loop con `hub`.
"""

import logging

import paho.mqtt.client as mqtt

from app.alerts import evaluate_reading
from app.config import get_settings
from app.db import SessionLocal
from app.ingest import handle_status, handle_telemetry
from app.live import hub
from app.schemas import DeviceOut, ReadingOut

log = logging.getLogger("canopy.mqtt")

TOPIC_TELEMETRY = "canopy/+/telemetry"
TOPIC_STATUS = "canopy/+/status"


def _on_connect(client: mqtt.Client, _userdata, _flags, reason_code, _props) -> None:
    if reason_code.is_failure:
        log.error("MQTT rechazó la conexión: %s", reason_code)
        return
    log.info("Conectado al broker MQTT")
    client.subscribe([(TOPIC_TELEMETRY, 1), (TOPIC_STATUS, 1)])


def _on_message(_client: mqtt.Client, _userdata, msg: mqtt.MQTTMessage) -> None:
    parts = msg.topic.split("/")
    if len(parts) != 3 or not parts[1]:
        return
    device_id, kind = parts[1][:64], parts[2]
    try:
        with SessionLocal() as db:
            if kind == "telemetry":
                result = handle_telemetry(db, device_id, msg.payload)
                if result:
                    device, reading = result
                    evaluate_reading(db, device, reading)
                    if device.owner_id is not None:
                        hub.send_threadsafe(
                            device.owner_id,
                            {
                                "type": "reading",
                                "space_id": reading.space_id,
                                "reading": ReadingOut.model_validate(reading).model_dump(mode="json"),
                                "device": DeviceOut.from_device(device).model_dump(mode="json"),
                            },
                        )
            elif kind == "status":
                device = handle_status(db, device_id, msg.payload)
                if device and device.owner_id is not None:
                    hub.send_threadsafe(
                        device.owner_id,
                        {
                            "type": "device",
                            "space_id": device.space_id,
                            "device": DeviceOut.from_device(device).model_dump(mode="json"),
                        },
                    )
    except Exception:
        # Un mensaje malo nunca debe tumbar la ingesta
        log.exception("Error procesando %s", msg.topic)


class MqttBridge:
    def __init__(self) -> None:
        self.client: mqtt.Client | None = None

    def start(self) -> None:
        settings = get_settings()
        if not settings.mqtt_host:
            log.info("MQTT_HOST no definido: ingesta de sensores desactivada")
            return
        # clean_session=False: el broker conserva la suscripción y encola lo que llegue
        # mientras el backend está caído (se procesa al reconectar)
        client = mqtt.Client(
            mqtt.CallbackAPIVersion.VERSION2, client_id="canopy-backend", clean_session=False
        )
        if settings.mqtt_user:
            client.username_pw_set(settings.mqtt_user, settings.mqtt_password)
        client.on_connect = _on_connect
        client.on_message = _on_message
        client.reconnect_delay_set(min_delay=1, max_delay=30)
        # connect_async + loop_start: si el broker aún no está arriba, reintenta solo
        client.connect_async(settings.mqtt_host, settings.mqtt_port, keepalive=30)
        client.loop_start()
        self.client = client

    def stop(self) -> None:
        if self.client is not None:
            self.client.disconnect()
            self.client.loop_stop()
            self.client = None


bridge = MqttBridge()
