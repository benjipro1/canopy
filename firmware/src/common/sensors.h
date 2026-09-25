#pragma once

#include <Arduino.h>

// Una medición; NAN = el sensor no aporta ese valor.
struct Measurement {
  float temp = NAN;  // °C
  float rh = NAN;    // %
  float lux = NAN;   // lx

  bool empty() const { return isnan(temp) && isnan(rh) && isnan(lux); }
};

// Detecta al arrancar qué sensores hay conectados y los lee.
//   I²C: SHT4x/SHT3x (0x44/0x45), AHT20 (0x38), BME280 (0x76/0x77), BH1750 (0x23/0x5C)
//        ESP32: SDA=21, SCL=22 · Uno R4 WiFi: pines SDA/SCL y también el conector Qwiic
//   DHT22: por el pin configurado (dhtPin, 0 = no usar)
namespace sensors {
void begin(uint8_t dhtPin);
Measurement read();
String summary();  // "clima: SHT4x · luz: BH1750", para el log
}  // namespace sensors
