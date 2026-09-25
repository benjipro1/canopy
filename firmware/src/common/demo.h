#pragma once

#include "sensors.h"

// Valores sintéticos con variación suave (modo demo: probar la cadena completa sin sensores)
inline Measurement demoMeasurement() {
  float t = millis() / 1000.0f;
  Measurement m;
  m.temp = 24.0f + 1.5f * sinf(t / 900.0f) + random(-10, 10) / 100.0f;
  m.rh = 60.0f - 5.0f * sinf(t / 900.0f) + random(-50, 50) / 100.0f;
  m.lux = 42000.0f + random(-800, 800);
  return m;
}
