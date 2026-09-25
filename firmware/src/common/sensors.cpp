#include "sensors.h"

#include <Adafruit_AHTX0.h>
#include <Adafruit_BME280.h>
#include <Adafruit_SHT31.h>
#include <Adafruit_SHT4x.h>
#include <BH1750.h>
#include <DHT.h>
#include <Wire.h>

namespace {

Adafruit_SHT4x sht4x;
Adafruit_SHT31 *sht31 = nullptr;
Adafruit_AHTX0 aht;
Adafruit_BME280 bme;
BH1750 *bh1750 = nullptr;
DHT *dht = nullptr;

// Sensor de temperatura/humedad elegido (se usa el primero que se encuentre)
enum class Climate { None, Sht4x, Sht31, Aht20, Bme280, Dht22 } climate = Climate::None;
const char *climateBus = "";
const char *lightBus = "";

// Buses donde buscar: el Uno R4 WiFi tiene además el conector Qwiic (Wire1)
struct Bus {
  TwoWire *wire;
  const char *name;
};
#if defined(ARDUINO_UNOR4_WIFI)
const Bus BUSES[] = {{&Wire, "SDA/SCL"}, {&Wire1, "Qwiic"}};
#else
const Bus BUSES[] = {{&Wire, "I2C"}};
#endif

bool present(TwoWire *wire, uint8_t address) {
  wire->beginTransmission(address);
  return wire->endTransmission() == 0;
}

bool detectClimateOn(TwoWire *wire) {
  for (uint8_t addr : {0x44, 0x45}) {
    if (!present(wire, addr)) continue;
    // SHT4x y SHT3x comparten dirección: se prueba primero el protocolo del SHT4x
    if (sht4x.begin(wire)) {
      sht4x.setPrecision(SHT4X_HIGH_PRECISION);
      sht4x.setHeater(SHT4X_NO_HEATER);
      climate = Climate::Sht4x;
      return true;
    }
    sht31 = new Adafruit_SHT31(wire);
    if (sht31->begin(addr)) {
      climate = Climate::Sht31;
      return true;
    }
    delete sht31;
    sht31 = nullptr;
  }
  if (present(wire, 0x38) && aht.begin(wire)) {
    climate = Climate::Aht20;
    return true;
  }
  for (uint8_t addr : {0x76, 0x77}) {
    // begin() verifica el chip ID: un BMP280 (sin humedad) no pasa
    if (present(wire, addr) && bme.begin(addr, wire)) {
      climate = Climate::Bme280;
      return true;
    }
  }
  return false;
}

bool detectLightOn(TwoWire *wire) {
  for (uint8_t addr : {0x23, 0x5C}) {
    if (!present(wire, addr)) continue;
    bh1750 = new BH1750(addr);
    if (bh1750->begin(BH1750::CONTINUOUS_HIGH_RES_MODE, addr, wire)) return true;
    delete bh1750;
    bh1750 = nullptr;
  }
  return false;
}

void detectDht(uint8_t dhtPin) {
  if (dhtPin == 0) return;
  // El DHT no se puede "detectar": se intenta una lectura
  dht = new DHT(dhtPin, DHT22);
  dht->begin();
  delay(2100);  // el DHT22 necesita ~2 s tras encender
  if (!isnan(dht->readTemperature())) {
    climate = Climate::Dht22;
    climateBus = "pin";
    return;
  }
  delete dht;
  dht = nullptr;
}

}  // namespace

namespace sensors {

void begin(uint8_t dhtPin) {
  for (const Bus &bus : BUSES) {
    bus.wire->begin();
    if (climate == Climate::None && detectClimateOn(bus.wire)) climateBus = bus.name;
    if (bh1750 == nullptr && detectLightOn(bus.wire)) lightBus = bus.name;
  }
  if (climate == Climate::None) detectDht(dhtPin);
}

Measurement read() {
  Measurement m;
  sensors_event_t hum, temp;
  switch (climate) {
    case Climate::Sht4x:
      if (sht4x.getEvent(&hum, &temp)) {
        m.temp = temp.temperature;
        m.rh = hum.relative_humidity;
      }
      break;
    case Climate::Sht31:
      m.temp = sht31->readTemperature();
      m.rh = sht31->readHumidity();
      break;
    case Climate::Aht20:
      if (aht.getEvent(&hum, &temp)) {
        m.temp = temp.temperature;
        m.rh = hum.relative_humidity;
      }
      break;
    case Climate::Bme280:
      m.temp = bme.readTemperature();
      m.rh = bme.readHumidity();
      break;
    case Climate::Dht22:
      m.temp = dht->readTemperature();
      m.rh = dht->readHumidity();
      break;
    case Climate::None:
      break;
  }
  if (bh1750 != nullptr) {
    float lux = bh1750->readLightLevel();
    if (lux >= 0) m.lux = lux;  // -1/-2 = error de lectura
  }
  return m;
}

String summary() {
  static const char *names[] = {"ninguno", "SHT4x", "SHT3x", "AHT20", "BME280", "DHT22"};
  String s = String("clima: ") + names[static_cast<int>(climate)];
  if (climate != Climate::None) s += String(" (") + climateBus + ")";
  s += bh1750 ? String(" · luz: BH1750 (") + lightBus + ")" : String(" · luz: ninguno");
  return s;
}

}  // namespace sensors
