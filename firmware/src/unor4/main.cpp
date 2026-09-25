// Nodo de Canopy para Arduino Uno R4 WiFi.
// Lee temperatura, humedad y luz, y las publica por MQTT cada INTERVAL_SECONDS (docs/MQTT.md).
// Configuración en include/secrets.h (copia de secrets.example.h).
//
// Matriz de LEDs: WiFi = conectando · copa de Canopy = OK · X = sin broker · ! = sin sensores

#include <Arduino.h>
#include <MQTT.h>
#include <WiFiS3.h>

#if __has_include("secrets.h")
#include "secrets.h"
#else
#error "Falta include/secrets.h: copia include/secrets.example.h como secrets.h y completa tus datos"
#endif

#include "buffer.h"
#include "demo.h"
#include "payload.h"
#include "sensors.h"
#include "status_matrix.h"

#ifndef CANOPY_FW_VERSION
#define CANOPY_FW_VERSION "dev"
#endif
#ifndef INTERVAL_SECONDS
#define INTERVAL_SECONDS 60
#endif
#ifndef DHT_PIN
#define DHT_PIN 2
#endif

#ifdef CANOPY_DEMO
static const char *FW = CANOPY_FW_VERSION "-r4-demo";
#else
static const char *FW = CANOPY_FW_VERSION "-r4";
#endif

static WiFiClient net;
static MQTTClient mqtt(512);
static PendingQueue<120> pending;  // 2 h a 1 lectura/min
static String deviceId, topicTelemetry, topicStatus;
static unsigned long lastSample = 0, lastMqttAttempt = 0, lastWifiAttempt = 0, mqttBackoff = 2000;

// --- Hora: el ESP32-S3 del R4 la obtiene por NTP; se guarda una referencia y se avanza con millis() ---
static unsigned long epochBase = 0, millisBase = 0, lastTimeSync = 0;

static void syncTime() {
  unsigned long t = WiFi.getTime();
  lastTimeSync = millis();
  if (t > 1700000000UL) {  // posterior a nov. 2023: hora válida
    epochBase = t;
    millisBase = millis();
  }
}

static time_t now() { return epochBase ? epochBase + (millis() - millisBase) / 1000 : 0; }

static void flashLed() {
  digitalWrite(LED_BUILTIN, HIGH);
  delay(30);
  digitalWrite(LED_BUILTIN, LOW);
}

// --- WiFi ---
// Si no conecta, muestra si la red está al alcance y en qué canal (el R4 solo usa 2.4 GHz)
static void diagnoseWifi() {
  int count = WiFi.scanNetworks();
  int matches = 0;
  for (int i = 0; i < count; i++) {
    if (strcmp(WiFi.SSID(i), WIFI_SSID) != 0) continue;
    matches++;
    Serial.print("[wifi]   visto " WIFI_SSID " · canal ");
    Serial.print(WiFi.channel(i));
    Serial.print(" · RSSI ");
    Serial.print(WiFi.RSSI(i));
    Serial.print(" dBm · cifrado ");
    Serial.println(WiFi.encryptionType(i));
  }
  if (matches == 0) {
    Serial.print("[wifi]   " WIFI_SSID " no aparece en 2.4 GHz (");
    Serial.print(count);
    Serial.println(" redes visibles): ¿solo 5 GHz?");
  } else {
    Serial.println("[wifi]   la red se ve: revisa la clave o si la red exige registrar la MAC del equipo");
    uint8_t mac[6];
    WiFi.macAddress(mac);
    char text[18];
    snprintf(text, sizeof(text), "%02X:%02X:%02X:%02X:%02X:%02X", mac[0], mac[1], mac[2], mac[3], mac[4], mac[5]);
    Serial.print("[wifi]   MAC de este equipo: ");
    Serial.println(text);
  }
}

static bool connectWifi() {
  status::show(status::Icon::Wifi);
  Serial.print("[wifi] conectando a " WIFI_SSID "…");
  for (int i = 0; i < 3 && WiFi.status() != WL_CONNECTED; i++) {
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    for (int j = 0; j < 20 && WiFi.status() != WL_CONNECTED; j++) delay(500);
  }
  lastWifiAttempt = millis();
  if (WiFi.status() != WL_CONNECTED) {
    Serial.print(" falló (estado ");
    Serial.print(WiFi.status());
    Serial.println(")");
    diagnoseWifi();
    status::show(status::Icon::Error);
    return false;
  }
  // La IP puede tardar un instante en asignarse
  for (int i = 0; i < 20 && WiFi.localIP() == IPAddress(0, 0, 0, 0); i++) delay(250);
  Serial.print(" OK · IP ");
  Serial.print(WiFi.localIP());
  Serial.print(" · RSSI ");
  Serial.print(WiFi.RSSI());
  Serial.println(" dBm");
  return true;
}

// --- MQTT ---
static bool connectMqtt() {
  mqtt.begin(MQTT_HOST, MQTT_PORT, net);
  mqtt.setKeepAlive(30);
  mqtt.setCleanSession(true);
  mqtt.setWill(topicStatus.c_str(), "offline", true, 1);  // lo publica el broker si el nodo se cae
  String clientId = "canopy-" + deviceId;
  Serial.print("[mqtt] conectando a " MQTT_HOST ":");
  Serial.print(MQTT_PORT);
  Serial.print(" como ");
  Serial.print(clientId);
  Serial.print("…");
  if (!mqtt.connect(clientId.c_str(), MQTT_USER, MQTT_PASSWORD)) {
    Serial.print(" falló (error ");
    Serial.print(mqtt.lastError());
    Serial.print(", código ");
    Serial.print(mqtt.returnCode());
    Serial.println(")");
    status::show(status::Icon::Error);
    return false;
  }
  mqtt.publish(topicStatus.c_str(), "online", true, 1);
  Serial.println(" OK");
  status::show(status::Icon::Ok);
  return true;
}

static bool publish(const Pending &p) {
  String payload = telemetryJson(p, FW, WiFi.RSSI());
  bool ok = mqtt.publish(topicTelemetry.c_str(), payload.c_str(), false, 1);
  Serial.print(ok ? "[pub] ok " : "[pub] FALLÓ ");
  Serial.println(payload);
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
  Pending p{now(), measure()};
  if (p.m.empty()) {
    Serial.println("[sensor] sin datos (¿hay un sensor conectado?)");
    status::show(status::Icon::NoSensor);
    return;
  }
  if (mqtt.connected() && pending.empty() && publish(p)) {
    status::show(status::Icon::Ok);
    flashLed();
    return;
  }
  // Sin hora no sirve guardarla: el servidor la fecharía al llegar, no cuando se midió
  if (p.ts > 0) {
    pending.push(p);
    Serial.print("[buffer] guardada, pendientes: ");
    Serial.println(pending.size());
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
  for (int i = 0; i < 30 && !Serial; i++) delay(100);  // espera breve al monitor serie
  pinMode(LED_BUILTIN, OUTPUT);
  status::begin();
  Serial.print("\n=== Canopy nodo · Uno R4 WiFi · fw ");
  Serial.print(FW);
  Serial.println(" ===");

  if (WiFi.status() == WL_NO_MODULE) {
    Serial.println("[wifi] no responde el módulo WiFi (ESP32-S3)");
    status::show(status::Icon::Error);
    while (true) delay(1000);
  }
  Serial.print("[wifi] firmware del módulo: ");
  Serial.println(WiFi.firmwareVersion());

#ifdef DEVICE_ID
  deviceId = DEVICE_ID;
#else
  uint8_t mac[6];
  WiFi.macAddress(mac);
  char id[20];
  snprintf(id, sizeof(id), "unor4-%02x%02x%02x", mac[3], mac[4], mac[5]);
  deviceId = id;
#endif
  topicTelemetry = "canopy/" + deviceId + "/telemetry";
  topicStatus = "canopy/" + deviceId + "/status";
  Serial.print("[config] id ");
  Serial.print(deviceId);
  Serial.print(" · cada ");
  Serial.print(INTERVAL_SECONDS);
  Serial.println(" s");

#ifdef CANOPY_DEMO
  Serial.println("[sensor] MODO DEMO: valores sintéticos");
#else
  sensors::begin(DHT_PIN);
  Serial.print("[sensor] ");
  Serial.println(sensors::summary());
#endif

  if (connectWifi()) {
    // Un solo intento: algunas redes bloquean NTP y cada intento bloquea varios segundos.
    // Sin hora las lecturas igual sirven (el servidor usa la suya); solo no se pueden guardar en el buffer.
    syncTime();
    Serial.println(epochBase ? "[hora] sincronizada por NTP" : "[hora] sin NTP por ahora (reintenta cada 5 min)");
    connectMqtt();
  }
  lastMqttAttempt = millis();
  lastSample = millis() - INTERVAL_SECONDS * 1000UL;  // primera lectura inmediata
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    if (millis() - lastWifiAttempt > 15000) connectWifi();
  } else {
    mqtt.loop();
    // Reconexión a MQTT con espera creciente (2 s → 60 s)
    if (!mqtt.connected() && millis() - lastMqttAttempt > mqttBackoff) {
      lastMqttAttempt = millis();
      mqttBackoff = connectMqtt() ? 2000 : min(mqttBackoff * 2, 60000UL);
    }
    if (mqtt.connected()) flushPending();
    // Resincroniza la hora cada hora (o cada 5 min si aún no la tiene)
    if (millis() - lastTimeSync > (epochBase ? 3600000UL : 300000UL)) syncTime();
  }

  if (millis() - lastSample >= INTERVAL_SECONDS * 1000UL) {
    lastSample = millis();
    sample();
  }
  delay(10);
}
