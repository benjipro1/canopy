#include "payload.h"

#include <ArduinoJson.h>

String telemetryJson(const Pending &p, const char *firmware, long rssi) {
  JsonDocument doc;
  if (p.ts > 0) doc["ts"] = (unsigned long)p.ts;
  // Redondeo al publicar (evita 24.200001 en el JSON)
  if (!isnan(p.m.temp)) doc["temp"] = serialized(String(p.m.temp, 1));
  if (!isnan(p.m.rh)) doc["rh"] = serialized(String(p.m.rh, 1));
  if (!isnan(p.m.lux)) doc["lux"] = (long)lroundf(p.m.lux);
  doc["fw"] = firmware;
  doc["rssi"] = rssi;
  String out;
  serializeJson(doc, out);
  return out;
}
