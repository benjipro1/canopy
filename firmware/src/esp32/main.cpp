// Nodo de Canopy: lee temperatura, humedad y luz, y las publica por MQTT cada `intervalSeconds`.
// Contrato: docs/MQTT.md
//
// Primer arranque (o tras mantener BOOT 5 s): crea la red WiFi "Canopy-XXXXXX" (clave canopy-setup).
// Conéctate desde el celular, elige tu WiFi y completa la IP del broker. Queda guardado.

#include <Arduino.h>
#include <MQTT.h>
#include <WiFi.h>
#include <WiFiManager.h>
#include <time.h>

#include "buffer.h"
#include "config.h"
#include "demo.h"
#include "payload.h"
#include "sensors.h"

#ifndef CANOPY_FW_VERSION
#define CANOPY_FW_VERSION "dev"
#endif

#ifdef CANOPY_DEMO
static const char *FW = CANOPY_FW_VERSION "-demo";
#else
static const char *FW = CANOPY_FW_VERSION;
#endif

static const int LED_PIN = 2;        // LED azul del DevKit
static const int BOOT_PIN = 0;       // botón BOOT: mantener 5 s = borrar configuración
static const char *PORTAL_PASSWORD = "canopy-setup";

static Config cfg;
static WiFiClient net;
static MQTTClient mqtt(512);
static PendingQueue<120> pending;  // 2 h a 1 lectura/min
static String topicTelemetry, topicStatus;
static unsigned long lastSample = 0, lastMqttAttempt = 0, mqttBackoff = 2000;

// --- LED ---
static void blink(int times, int ms) {
  for (int i = 0; i < times; i++) {
    digitalWrite(LED_PIN, HIGH);
    delay(ms);
    digitalWrite(LED_PIN, LOW);
    delay(ms);
  }
}

// --- Hora (NTP) ---
static bool timeValid() { return time(nullptr) > 1700000000; }  // posterior a nov. 2023

// --- Configuración por portal WiFi ---
static void runWifiSetup(bool forcePortal) {
  WiFiManager wm;
  bool shouldSave = false;
  wm.setSaveParamsCallback([&shouldSave]() { shouldSave = true; });
  wm.setConfigPortalTimeout(300);  // 5 min sin configurar -> reinicia y reintenta
  wm.setTitle("Canopy");

  char port[6], interval[6], dht[4];
  snprintf(port, sizeof(port), "%u", cfg.mqttPort);
  snprintf(interval, sizeof(interval), "%u", cfg.intervalSeconds);
  snprintf(dht, sizeof(dht), "%u", cfg.dhtPin);

  WiFiManagerParameter pHost("host", "IP del broker MQTT (tu servidor o PC)", cfg.mqttHost.c_str(), 64);
  WiFiManagerParameter pPort("port", "Puerto MQTT", port, 6);
  WiFiManagerParameter pUser("user", "Usuario MQTT", cfg.mqttUser.c_str(), 32);
  WiFiManagerParameter pPass("pass", "Clave MQTT", cfg.mqttPassword.c_str(), 64);
  WiFiManagerParameter pId("id", "ID del nodo", cfg.deviceId.c_str(), 64);
  WiFiManagerParameter pInterval("interval", "Segundos entre lecturas", interval, 6);
  WiFiManagerParameter pDht("dht", "GPIO del DHT22 (0 = no tengo)", dht, 4);
  for (WiFiManagerParameter *p : {&pHost, &pPort, &pUser, &pPass, &pId, &pInterval, &pDht}) {
    wm.addParameter(p);
  }

  String apName = "Canopy-" + cfg.deviceId.substring(cfg.deviceId.length() - 6);
  bool connected = forcePortal || cfg.mqttHost.isEmpty()
                       ? wm.startConfigPortal(apName.c_str(), PORTAL_PASSWORD)
                       : wm.autoConnect(apName.c_str(), PORTAL_PASSWORD);

  if (shouldSave) {
    cfg.mqttHost = pHost.getValue();
    cfg.mqttPort = atoi(pPort.getValue());
    cfg.mqttUser = pUser.getValue();
    cfg.mqttPassword = pPass.getValue();
    cfg.deviceId = pId.getValue();
    cfg.intervalSeconds = atoi(pInterval.getValue());
    cfg.dhtPin = atoi(pDht.getValue());
    cfg.save();
    Serial.println("[config] guardada");
  }
  if (!connected) {
    Serial.println("[wifi] sin configurar a tiempo, reinicio");
    ESP.restart();
  }
}

static void checkResetButton() {
  if (digitalRead(BOOT_PIN) != LOW) return;
  unsigned long start = millis();
  while (digitalRead(BOOT_PIN) == LOW) {
    digitalWrite(LED_PIN, (millis() / 100) % 2);  // parpadeo rápido mientras se mantiene
    if (millis() - start > 5000) {
      Serial.println("[config] BOOT 5 s: borrando configuración y WiFi");
      Config::erase();
      WiFiManager().resetSettings();
      blink(10, 50);
      ESP.restart();
    }
    delay(10);
  }
  digitalWrite(LED_PIN, LOW);
}

// --- MQTT ---
static bool connectMqtt() {
  mqtt.begin(cfg.mqttHost.c_str(), cfg.mqttPort, net);
  mqtt.setKeepAlive(30);
  mqtt.setCleanSession(true);
  mqtt.setWill(topicStatus.c_str(), "offline", true, 1);  // lo publica el broker si el nodo se cae
  String clientId = "canopy-" + cfg.deviceId;
  Serial.printf("[mqtt] conectando a %s:%u como %s…\n", cfg.mqttHost.c_str(), cfg.mqttPort, clientId.c_str());
  if (!mqtt.connect(clientId.c_str(), cfg.mqttUser.c_str(), cfg.mqttPassword.c_str())) {
    Serial.printf("[mqtt] falló (error %d, código %d)\n", mqtt.lastError(), mqtt.returnCode());
    return false;
  }
  mqtt.publish(topicStatus.c_str(), "online", true, 1);
  Serial.println("[mqtt] conectado");
  return true;
}

static bool publish(const Pending &p) {
  String payload = telemetryJson(p, FW, WiFi.RSSI());
  bool ok = mqtt.publish(topicTelemetry.c_str(), payload.c_str(), false, 1);
  Serial.printf("[pub] %s %s\n", ok ? "ok" : "FALLÓ", payload.c_str());
  return ok;
}

// --- Medición ---
static Measurement measure() {
#ifdef CANOPY_DEMO
  return demoMeasurement();
#else
  return sensors::read();
#endif
}

static void sample() {
  Pending p{timeValid() ? time(nullptr) : 0, measure()};
  if (p.m.empty()) {
    Serial.println("[sensor] sin datos (¿hay un sensor conectado?)");
    blink(3, 80);
    return;
  }
  if (mqtt.connected() && pending.empty() && publish(p)) {
    blink(1, 30);
    return;
  }
  // Sin hora no sirve guardarla: el servidor la fecharía al llegar, no cuando se midió
  if (p.ts > 0) {
    pending.push(p);
    Serial.printf("[buffer] guardada (%u pendientes)\n", pending.size());
  }
}

static void flushPending() {
  while (!pending.empty() && mqtt.connected()) {
    if (!publish(pending.front())) return;
    pending.pop();
    mqtt.loop();
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BOOT_PIN, INPUT_PULLUP);
  delay(200);
  Serial.printf("\n=== Canopy nodo · fw %s ===\n", FW);

  WiFi.mode(WIFI_STA);
  cfg.load();
  runWifiSetup(false);
  Serial.printf("[wifi] conectado a %s · IP %s · RSSI %d dBm\n", WiFi.SSID().c_str(),
                WiFi.localIP().toString().c_str(), WiFi.RSSI());
  WiFi.setAutoReconnect(true);

  topicTelemetry = "canopy/" + cfg.deviceId + "/telemetry";
  topicStatus = "canopy/" + cfg.deviceId + "/status";
  Serial.printf("[config] id %s · broker %s:%u · cada %u s\n", cfg.deviceId.c_str(), cfg.mqttHost.c_str(),
                cfg.mqttPort, cfg.intervalSeconds);

  configTime(0, 0, "pool.ntp.org", "time.google.com");  // UTC; el servidor maneja zonas horarias

#ifdef CANOPY_DEMO
  Serial.println("[sensor] MODO DEMO: valores sintéticos");
#else
  sensors::begin(cfg.dhtPin);
  Serial.printf("[sensor] %s\n", sensors::summary().c_str());
#endif

  if (connectMqtt()) mqttBackoff = 2000;
  lastMqttAttempt = millis();
  lastSample = millis() - cfg.intervalSeconds * 1000UL;  // primera lectura inmediata
}

void loop() {
  checkResetButton();
  mqtt.loop();

  // Reconexión a MQTT con espera creciente (2 s → 60 s)
  if (!mqtt.connected() && WiFi.isConnected() && millis() - lastMqttAttempt > mqttBackoff) {
    lastMqttAttempt = millis();
    if (connectMqtt()) {
      mqttBackoff = 2000;
    } else {
      mqttBackoff = min(mqttBackoff * 2, 60000UL);
      blink(2, 150);
    }
  }
  if (mqtt.connected()) flushPending();

  if (millis() - lastSample >= cfg.intervalSeconds * 1000UL) {
    lastSample = millis();
    sample();
  }
  delay(10);
}
