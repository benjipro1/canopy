#pragma once

#include <Arduino.h>

// Configuración del nodo, guardada en la memoria no volátil (NVS) del ESP32.
// Se completa desde el portal WiFi la primera vez (ver main.cpp).
struct Config {
  String mqttHost;           // IP del servidor/PC con el broker
  uint16_t mqttPort = 1883;
  String mqttUser = "canopy";
  String mqttPassword;
  String deviceId;           // único y estable; por defecto esp32-<últimos 6 hex de la MAC>
  uint16_t intervalSeconds = 60;
  uint8_t dhtPin = 4;        // GPIO de un DHT22 (0 = sin DHT)

  void load();
  void save() const;
  static void erase();
  static String defaultDeviceId();
};
