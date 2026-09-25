// Copia este archivo como secrets.h (en esta misma carpeta) y completa tus datos.
// secrets.h está en .gitignore: nunca se sube al repositorio.
//
// Lo usa el Arduino Uno R4 WiFi (el ESP32 se configura desde su portal WiFi).
#pragma once

// WiFi de 2.4 GHz con clave simple (WPA2-Personal)
#define WIFI_SSID "mi-wifi"
#define WIFI_PASSWORD "mi-clave"

// Broker MQTT: IP en la red local del equipo con Docker (servidor o PC)
#define MQTT_HOST "192.168.1.50"
#define MQTT_PORT 1883
#define MQTT_USER "canopy"
#define MQTT_PASSWORD "cambia-esta-clave"

// Opcionales
// #define DEVICE_ID "unor4-carpa-a"   // por defecto: unor4-<últimos 6 hex de la MAC>
// #define INTERVAL_SECONDS 60
// #define DHT_PIN 2                    // pin de un DHT22 (0 = sin DHT)
