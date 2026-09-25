#include "config.h"

#include <Preferences.h>
#include <WiFi.h>

static const char *NS = "canopy";

String Config::defaultDeviceId() {
  uint8_t mac[6];
  WiFi.macAddress(mac);
  char id[20];
  snprintf(id, sizeof(id), "esp32-%02x%02x%02x", mac[3], mac[4], mac[5]);
  return String(id);
}

void Config::load() {
  Preferences prefs;
  prefs.begin(NS, true);
  mqttHost = prefs.getString("host", "");
  mqttPort = prefs.getUShort("port", 1883);
  mqttUser = prefs.getString("user", "canopy");
  mqttPassword = prefs.getString("pass", "");
  deviceId = prefs.getString("id", "");
  intervalSeconds = prefs.getUShort("interval", 60);
  dhtPin = prefs.getUChar("dht", 4);
  prefs.end();
  if (deviceId.isEmpty()) deviceId = defaultDeviceId();
  if (intervalSeconds < 5) intervalSeconds = 5;
}

void Config::save() const {
  Preferences prefs;
  prefs.begin(NS, false);
  prefs.putString("host", mqttHost);
  prefs.putUShort("port", mqttPort);
  prefs.putString("user", mqttUser);
  prefs.putString("pass", mqttPassword);
  prefs.putString("id", deviceId);
  prefs.putUShort("interval", intervalSeconds);
  prefs.putUChar("dht", dhtPin);
  prefs.end();
}

void Config::erase() {
  Preferences prefs;
  prefs.begin(NS, false);
  prefs.clear();
  prefs.end();
}
