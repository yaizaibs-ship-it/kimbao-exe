#include "store.h"
#include <Preferences.h>
#include <LittleFS.h>

static Config C; static Preferences prefs; static bool dirty = false; static uint32_t dirtyAt = 0;

namespace Store {
Config& cfg() { return C; }

int modeFromName(const char* s) {
  if (!s) return -1;
  for (int i = 0; i < MODE_COUNT; i++) if (strcasecmp(s, KMODE_NAMES[i]) == 0) return i;
  return -1;
}

void configToJson(JsonObject o) {
  o["mode"] = KMODE_NAMES[C.mode];
  o["idleMode"] = C.idleMode == IDLE_KEEP ? "KEEP" : KMODE_NAMES[C.idleMode];
  o["brightness"] = C.brightness; o["animSpeed"] = C.animSpeed;
  o["blinkMin"] = C.blinkMin; o["blinkMax"] = C.blinkMax;
  o["autoInterval"] = C.autoInterval; o["rotation"] = C.rotation; o["textLoop"] = C.textLoop; o["colorMode"] = C.colorMode;
  JsonArray am = o["autoModes"].to<JsonArray>();
  for (int i = 0; i < MODE_AUTO; i++) if (C.autoMask & (1 << i)) am.add(KMODE_NAMES[i]);
  JsonDocument od; if (!deserializeJson(od, C.outfitJson)) o["outfit"] = od.as<JsonObjectConst>();
}

bool configFromJson(JsonObjectConst o) {
  bool ok = true;
  if (o["mode"].is<const char*>()) { int m = modeFromName(o["mode"]); if (m >= 0) C.mode = m; else ok = false; }
  if (o["idleMode"].is<const char*>()) { const char* s = o["idleMode"]; int m = modeFromName(s);
    if (strcasecmp(s, "KEEP") == 0) C.idleMode = IDLE_KEEP; else if (m >= 0) C.idleMode = m; else ok = false; }
  if (o["brightness"].is<int>()) C.brightness = constrain((int)o["brightness"], 5, 255);
  if (o["animSpeed"].is<int>()) C.animSpeed = constrain((int)o["animSpeed"], 25, 300);
  if (o["blinkMin"].is<int>()) C.blinkMin = constrain((int)o["blinkMin"], 1, 60);
  if (o["blinkMax"].is<int>()) C.blinkMax = constrain((int)o["blinkMax"], 1, 60);
  if (C.blinkMax < C.blinkMin) C.blinkMax = C.blinkMin;
  if (o["autoInterval"].is<int>()) { int v = o["autoInterval"]; C.autoInterval = (v == 15 || v == 30 || v == 60 || v == 300) ? v : C.autoInterval; if (!(v == 15 || v == 30 || v == 60 || v == 300)) ok = false; }
  if (o["rotation"].is<int>()) C.rotation = ((int)o["rotation"] == 3) ? 3 : 1;
  if (o["colorMode"].is<int>()) C.colorMode = constrain((int)o["colorMode"], 0, 2);
  if (o["textLoop"].is<bool>()) C.textLoop = o["textLoop"];
  if (o["autoModes"].is<JsonArrayConst>()) {
    uint8_t mask = 0; for (const char* s : o["autoModes"].as<JsonArrayConst>()) { int m = modeFromName(s); if (m >= 0 && m < MODE_AUTO) mask |= 1 << m; }
    if (mask) C.autoMask = mask; else ok = false;
  }
  if (o["outfit"].is<JsonObjectConst>()) { C.outfitJson = ""; serializeJson(o["outfit"], C.outfitJson); }
  markDirty();
  return ok;
}

void load() {
  String s = prefs.getString("cfg", "");
  if (s.length()) { JsonDocument d; if (!deserializeJson(d, s)) configFromJson(d.as<JsonObjectConst>()); }
  dirty = false;
}
void saveNow() {
  JsonDocument d; configToJson(d.to<JsonObject>()); String s; serializeJson(d, s);
  prefs.putString("cfg", s); dirty = false;
}
void markDirty() { dirty = true; dirtyAt = millis(); }
void tick() { if (dirty && millis() - dirtyAt > 1500) saveNow(); }

void begin() {
  prefs.begin("kimbao", false);
  if (!LittleFS.begin(true)) Serial.println("[fs] LittleFS no disponible");
  if (!LittleFS.exists("/res")) LittleFS.mkdir("/res");
  load();
}

void factoryReset() {
  prefs.clear(); C = Config();
  LittleFS.remove("/text.json");
  File dir = LittleFS.open("/res"); std::vector<String> names;
  if (dir) { for (File f = dir.openNextFile(); f; f = dir.openNextFile()) names.push_back(String("/res/") + f.name()); }
  for (auto& n : names) LittleFS.remove(n);
  saveNow();
}

static bool atomicWrite(const String& path, const uint8_t* data, size_t len) {
  String tmp = path + ".tmp";
  File f = LittleFS.open(tmp, "w"); if (!f) return false;
  size_t w = f.write(data, len); f.close();
  if (w != len) { LittleFS.remove(tmp); return false; }
  LittleFS.remove(path); return LittleFS.rename(tmp, path);
}

bool saveText(const char* json, size_t len) { return atomicWrite("/text.json", (const uint8_t*)json, len); }
String loadTextJson() { File f = LittleFS.open("/text.json", "r"); if (!f) return ""; String s = f.readString(); f.close(); return s; }

bool parseText(const char* json, size_t len, std::vector<TextItem>& items, bool& loop) {
  JsonDocument d; if (deserializeJson(d, json, len)) return false;
  JsonObjectConst o = d.as<JsonObjectConst>(); if (!o["items"].is<JsonArrayConst>()) return false;
  loop = o["loop"] | true; items.clear();
  for (JsonObjectConst j : o["items"].as<JsonArrayConst>()) {
    if (items.size() >= 32) break;
    TextItem t; t.text = (const char*)(j["text"] | "");
    if (t.text.length() > 400) t.text = t.text.substring(0, 400);
    t.fg = rgb565FromHex(j["fg"] | "#ffffff"); t.bg = rgb565FromHex(j["bg"] | "#e8409c");
    t.font = fontIndex(j["font"] | "clasica"); t.size = constrain((int)(j["size"] | 3), 1, 6);
    const char* fx = j["effect"] | "static"; t.effect = FX_STATIC;
    for (int k = 0; k < FX_COUNT; k++) if (strcmp(fx, KEFFECT_NAMES[k]) == 0) t.effect = (KEffect)k;
    t.speed = constrain((int)(j["speed"] | 5), 1, 10); t.dur = constrain((int)(j["dur"] | 3000), 500, 60000);
    items.push_back(t);
  }
  return true;
}

bool validName(const char* n) {
  size_t l = n ? strlen(n) : 0; if (l == 0 || l > 31) return false;
  for (size_t i = 0; i < l; i++) { char c = n[i]; if (!(isalnum((unsigned char)c) || c == '_' || c == '-' || c == '.')) return false; }
  return n[0] != '.';
}
bool saveResource(const char* name, const uint8_t* data, size_t len) { return validName(name) && atomicWrite(String("/res/") + name, data, len); }
bool readResource(const char* name, std::vector<uint8_t>& out) {
  File f = LittleFS.open(String("/res/") + name, "r"); if (!f) return false;
  out.resize(f.size()); size_t r = f.read(out.data(), out.size()); f.close(); return r == out.size();
}
bool hasResource(const char* name) { return validName(name) && LittleFS.exists(String("/res/") + name); }
bool deleteResource(const char* name) { return validName(name) && LittleFS.remove(String("/res/") + name); }
void listResources(JsonArray arr) {
  File dir = LittleFS.open("/res"); if (!dir) return;
  for (File f = dir.openNextFile(); f; f = dir.openNextFile()) { JsonObject o = arr.add<JsonObject>(); o["name"] = f.name(); o["size"] = f.size(); }
}
size_t fsUsed() { return LittleFS.usedBytes(); }
size_t fsTotal() { return LittleFS.totalBytes(); }
}
