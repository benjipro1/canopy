#pragma once

// Íconos de estado en la matriz de LEDs 12×8 del Uno R4 WiFi.
#include <Arduino_LED_Matrix.h>

namespace status {

enum class Icon { Wifi, Ok, Error, NoSensor };

// Cada ícono: 8 filas de 12 columnas ('#' = LED encendido)
static const char *const WIFI[8] = {
    "............",
    "...######...",
    ".##......##.",
    "#...####...#",
    "..##....##..",
    "....####....",
    ".....##.....",
    ".....##.....",
};
// La marca de Canopy: la copa con su tronco, dos ramas y el brote central
static const char *const OK[8] = {
    "..########..",
    ".#........#.",
    "#..#.##.#..#",
    "#...####...#",
    "#....##....#",
    ".#...##...#.",
    "..#..##..#..",
    "...######...",
};
static const char *const ERROR[8] = {
    ".#........#.",
    "..#......#..",
    "...#....#...",
    "....#..#....",
    "....#..#....",
    "...#....#...",
    "..#......#..",
    ".#........#.",
};
static const char *const NO_SENSOR[8] = {
    ".....##.....",
    ".....##.....",
    ".....##.....",
    ".....##.....",
    ".....##.....",
    "............",
    ".....##.....",
    ".....##.....",
};

inline ArduinoLEDMatrix &matrix() {
  static ArduinoLEDMatrix instance;
  return instance;
}

inline void begin() { matrix().begin(); }

inline void show(Icon icon) {
  const char *const *rows = icon == Icon::Wifi    ? WIFI
                            : icon == Icon::Ok    ? OK
                            : icon == Icon::Error ? ERROR
                                                  : NO_SENSOR;
  static uint8_t frame[8][12];
  for (int y = 0; y < 8; y++) {
    for (int x = 0; x < 12; x++) frame[y][x] = rows[y][x] == '#';
  }
  matrix().renderBitmap(frame, 8, 12);
}

}  // namespace status
