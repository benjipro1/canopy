#pragma once

#include <Arduino.h>

#include "buffer.h"

// JSON de telemetría según docs/MQTT.md:
//   {"ts": 1790305400, "temp": 24.2, "rh": 59.1, "lux": 42200, "fw": "0.1.0", "rssi": -61}
String telemetryJson(const Pending &p, const char *firmware, long rssi);
