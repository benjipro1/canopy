#!/bin/sh
# Genera el archivo de contraseñas a partir de MQTT_USER / MQTT_PASSWORD en cada arranque.
set -e
cp /mosquitto/config-src/mosquitto.conf /mosquitto/config/mosquitto.conf
touch /mosquitto/config/passwd
mosquitto_passwd -b /mosquitto/config/passwd "$MQTT_USER" "$MQTT_PASSWORD"
chmod 0700 /mosquitto/config/passwd
chown mosquitto:mosquitto /mosquitto/config/passwd
exec mosquitto -c /mosquitto/config/mosquitto.conf
