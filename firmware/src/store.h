// Configuración persistente: NVS (Preferences) para ajustes, LittleFS para textos e imágenes.
#pragma once
#include <Arduino.h>
#include <ArduinoJson.h>
#include <vector>
#include "protocol_gen.h"
#include "textfx.h"

#define FW_VERSION "1.0.0"
#define IDLE_KEEP 255

struct Config {
  uint8_t mode = MODE_WARDROBE;      // último modo elegido (se restaura al encender)
  uint8_t idleMode = IDLE_KEEP;      // modo al desconectarse el móvil (KEEP = no cambiar)
  uint8_t brightness = 200;          // 5..255
  uint16_t animSpeed = 100;          // % (25..300)
  uint8_t blinkMin = 5, blinkMax = 8; // segundos entre parpadeos
  uint16_t autoInterval = 30;        // s: 15, 30, 60, 300
  uint8_t autoMask = 0b1101;         // bits por modo: WARDROBE|TEXT|SEWING|COMPUTER (por defecto sin TEXT si no hay frases)
  uint8_t rotation = 1;              // 1 ó 3 (girar 180°)
  uint8_t colorMode = 0;             // 0 estándar · 1 ajuste LilyGO completo · 2 solo gamma LilyGO
  String outfitJson = "{}";          // ids de prendas aplicadas (para que la app recupere el estado)
  bool textLoop = true;
};

namespace Store {
  void begin();
  Config& cfg();
  void load();
  void markDirty();             // guarda en NVS tras 1,5 s sin cambios
  void saveNow();
  void tick();
  void factoryReset();
  // textos
  bool saveText(const char* json, size_t len);
  String loadTextJson();
  bool parseText(const char* json, size_t len, std::vector<TextItem>& items, bool& loop);
  // recursos
  bool saveResource(const char* name, const uint8_t* data, size_t len);
  bool readResource(const char* name, std::vector<uint8_t>& out);
  bool deleteResource(const char* name);
  bool hasResource(const char* name);
  void listResources(JsonArray arr);
  bool validName(const char* name);
  size_t fsUsed(); size_t fsTotal();
  void configToJson(JsonObject o);
  bool configFromJson(JsonObjectConst o);
  int modeFromName(const char* s);
}
