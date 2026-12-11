// KIMBAO.exe — firmware para LILYGO T-Display S3
// Modos: Armario, Texto en bucle, Costura, Ordenador y Automático. Funciona solo, con batería,
// sin Wi-Fi y sin el móvil: todo se guarda en NVS/LittleFS y se restaura al encender.
#include <Arduino.h>
#include <ArduinoJson.h>
#include "board.h"
#include "protocol_gen.h"
#include "krle.h"
#include "textfx.h"
#include "anim_meta.h"
#include "store.h"
#include "link.h"

#include "miniz.h"   // descompresor zlib de la ROM del ESP32-S3

SET_LOOP_TASK_STACK_SIZE(24 * 1024);   // margen para JSON, textos y BLE

// Descomprime zlib con el estado en el heap: tinfl_decompressor ocupa ~11 KB y en la pila del
// bucle (8 KB por defecto) reiniciaba la placa al instalar las animaciones.
static size_t inflateTo(void* out, size_t outLen, const uint8_t* in, size_t inLen) {
  tinfl_decompressor* d = (tinfl_decompressor*)malloc(sizeof(tinfl_decompressor));
  if (!d) d = (tinfl_decompressor*)ps_malloc(sizeof(tinfl_decompressor));
  if (!d) return (size_t)-1;
  tinfl_init(d);
  size_t inSz = inLen, outSz = outLen;
  tinfl_status st = tinfl_decompress(d, in, &inSz, (mz_uint8*)out, (mz_uint8*)out, &outSz,
                                     TINFL_FLAG_PARSE_ZLIB_HEADER | TINFL_FLAG_USING_NON_WRAPPING_OUTPUT_BUF);
  free(d);
  return st == TINFL_STATUS_DONE ? outSz : (size_t)-1;
}

static LGFX_TDisplayS3 lcd;
static const size_t PIX = KB_SCREEN_W * KB_SCREEN_H;
static uint16_t *fb, *shown;            // fotograma de trabajo y lo que hay en pantalla (PSRAM)
static Canvas565 canvas;
static TextPlayer text;

// ---------- presentación sin parpadeos: solo se envían las filas que cambian ----------
static void present(bool force = false);
static void present(bool force) {
  int y0 = -1, y1 = -1;
  for (int y = 0; y < KB_SCREEN_H; y++) {
    if (force || memcmp(fb + y * KB_SCREEN_W, shown + y * KB_SCREEN_W, KB_SCREEN_W * 2)) { if (y0 < 0) y0 = y; y1 = y; }
  }
  if (y0 < 0) return;
  lcd.pushImage(0, y0, KB_SCREEN_W, y1 - y0 + 1, (const lgfx::rgb565_t*)(fb + y0 * KB_SCREEN_W));
  memcpy(shown + y0 * KB_SCREEN_W, fb + y0 * KB_SCREEN_W, (y1 - y0 + 1) * KB_SCREEN_W * 2);
}

// ---------- animaciones originales (fotogramas únicos copiados a PSRAM la primera vez) ----------
// Las animaciones originales se instalan desde la web app (recurso anim_<id>.z, zlib) y se
// descomprimen a PSRAM la primera vez que se muestran. Así el firmware es solo texto.
struct Anim {
  const KAnimMeta* meta; const char* file; uint16_t* frames = nullptr;
  uint8_t pos = 0; bool inBlink = false, afterBlink = false; uint32_t frameAt = 0, frameDur = 0, nextBlink = 0;
  size_t bytes() const { return (size_t)meta->frames * PIX * 2; }
  void unload() { if (frames) { free(frames); frames = nullptr; } }
  bool load() {
    if (frames) return true;
    std::vector<uint8_t> z; if (!Store::readResource(file, z)) return false;
    frames = (uint16_t*)ps_malloc(bytes()); if (!frames) return false;
    size_t n = inflateTo(frames, bytes(), z.data(), z.size());
    if (n != bytes()) { unload(); return false; }
    return true;
  }
  uint16_t* frame(uint8_t i) { return frames + (size_t)i * PIX; }
};
static Anim animComputer{&ANIM_COMPUTER_META, "anim_computer.z"}, animSewing{&ANIM_SEWING_META, "anim_sewing.z"};

// Pantalla propia (sin recursos): ventana XP rosa con un mensaje, con las fuentes pixel compartidas
static const char* noticeL1 = nullptr; static const char* noticeL2 = nullptr;
static void notice(const char* l1, const char* l2) {
  noticeL1 = l1; noticeL2 = l2;
  const uint16_t pink = rgb565FromHex("#f9cce9"), title = rgb565FromHex("#d82b91"), hi = rgb565FromHex("#f06cb8"),
                 border = rgb565FromHex("#e34a9f"), panel = rgb565FromHex("#fff0f8"), ink = rgb565FromHex("#81205d");
  canvas.fill(pink);
  canvas.rect(0, 0, KB_SCREEN_W, 16, title); canvas.rect(0, 0, KB_SCREEN_W, 2, hi);
  drawString(canvas, "\xE2\x99\xA5 KIMBAO.exe", 0, 6, 4, 1, 0xFFFF);
  canvas.rect(20, 40, 280, 100, border); canvas.rect(21, 41, 278, 98, panel);
  drawString(canvas, l1, 0, (KB_SCREEN_W - stringWidth(l1, 0, 2)) / 2, 62, 2, ink);
  drawString(canvas, l2, 0, (KB_SCREEN_W - stringWidth(l2, 0, 1)) / 2, 100, 1, ink);
  const char* bt = Link::connected() ? "Bluetooth: conectada a la app \xE2\x99\xA5" : "Bluetooth: esperando a la app (KIMBAO.exe)";
  drawString(canvas, bt, 0, (KB_SCREEN_W - stringWidth(bt, 0, 1)) / 2, 122, 1, border);
  present();
}

static uint32_t randBlink() { auto& c = Store::cfg(); return 1000UL * c.blinkMin + random(0, 1000UL * (c.blinkMax - c.blinkMin) + 1); }
static uint32_t scaled(uint32_t ms) { return max<uint32_t>(20, ms * 100 / Store::cfg().animSpeed); }

static void animStart(Anim& a, uint32_t now) {
  noticeL1 = nullptr;
  a.pos = 0; a.inBlink = a.afterBlink = false; a.frameAt = now; a.frameDur = scaled(a.meta->dur[0]); a.nextBlink = now + randBlink();
  memcpy(fb, a.frame(a.meta->seq[0]), PIX * 2); present();
}
static void animTick(Anim& a, uint32_t now) {
  if (now - a.frameAt < a.frameDur) return;
  a.frameAt = now; uint8_t show;
  const KAnimMeta* m = a.meta;
  if (a.inBlink) { a.inBlink = false; a.afterBlink = true; show = m->blinkHost; a.frameDur = scaled(m->dur[a.pos]); }
  else if (!a.afterBlink && m->seq[a.pos] == m->blinkHost && (int32_t)(now - a.nextBlink) >= 0) {
    a.inBlink = true; a.nextBlink = now + randBlink(); show = m->blink; a.frameDur = scaled(m->blinkDur);   // parpadeo
  } else {
    a.afterBlink = false; a.pos = (a.pos + 1) % m->seqLen; show = m->seq[a.pos]; a.frameDur = scaled(m->dur[a.pos]);
  }
  memcpy(fb, a.frame(show), PIX * 2); present();
}

// ---------- armario ----------
static bool wardrobeDirty = true;
static void showWardrobe() {
  std::vector<uint8_t> img;
  bool ok = Store::readResource("wardrobe.kimg", img) && kimg_decode(img.data(), img.size(), fb, PIX);
  wardrobeDirty = false;
  if (ok) noticeL1 = nullptr;
  if (!ok) { notice("Mi armario", "Conecta la app y pulsa Aplicar look"); return; }
  present();
}

// ---------- texto ----------
static void reloadText() {
  String j = Store::loadTextJson(); std::vector<TextItem> items; bool loop = Store::cfg().textLoop;
  if (j.length()) Store::parseText(j.c_str(), j.length(), items, loop);
  text.set(items, loop);
}

// ---------- motor de modos ----------
static uint8_t active = 255;        // modo mostrado ahora mismo (en AUTO, el sub-modo)
static uint32_t autoAt = 0; static uint8_t autoIdx = 0;
static void enter(uint8_t m, uint32_t now) {
  active = m;
  switch (m) {
    case MODE_WARDROBE: showWardrobe(); break;
    case MODE_TEXT: noticeL1 = nullptr; text.restart(); break;
    case MODE_SEWING: if (animSewing.load()) animStart(animSewing, now); else notice("Costura", "Instala las animaciones desde la app"); break;
    case MODE_COMPUTER: if (animComputer.load()) animStart(animComputer, now); else notice("Ordenador", "Instala las animaciones desde la app"); break;
  }
}
static uint8_t nextAuto(uint8_t from) {
  uint8_t mask = Store::cfg().autoMask;
  for (int k = 1; k <= MODE_AUTO; k++) { uint8_t m = (from + k) % MODE_AUTO; if (mask & (1 << m)) return m; }
  return MODE_WARDROBE;
}
static void applyMode(uint32_t now) {
  auto& c = Store::cfg();
  if (c.mode == MODE_AUTO) { autoIdx = nextAuto(MODE_AUTO - 1); autoAt = now; enter(autoIdx, now); }
  else enter(c.mode, now);
}
static void modeTick(uint32_t now) {
  auto& c = Store::cfg();
  if (c.mode == MODE_AUTO && now - autoAt >= 1000UL * c.autoInterval) { autoAt = now; autoIdx = nextAuto(autoIdx); enter(autoIdx, now); }
  switch (active) {
    case MODE_WARDROBE: if (wardrobeDirty) showWardrobe(); break;
    case MODE_TEXT: { static uint32_t last = 0; if (now - last >= 33) { last = now; text.render(canvas, now); present(); } break; }
    case MODE_SEWING: if (animSewing.frames) animTick(animSewing, now); break;
    case MODE_COMPUTER: if (animComputer.frames) animTick(animComputer, now); break;
  }
}

// ---------- estado ----------
static int batteryMv() { return analogReadMilliVolts(PIN_BAT_VOLT) * 2; }
static String statusJson() {
  JsonDocument d; JsonObject o = d.to<JsonObject>();
  o["fw"] = FW_VERSION; o["proto"] = KB_PROTO_VERSION; o["name"] = KB_DEVICE_NAME;
  o["showing"] = active < MODE_COUNT ? KMODE_NAMES[active] : "BOOT";
  Store::configToJson(o["config"].to<JsonObject>());
  o["battery_mV"] = batteryMv(); o["uptime_s"] = millis() / 1000; o["mtu"] = Link::mtu();
  o["fsUsed"] = Store::fsUsed(); o["fsTotal"] = Store::fsTotal(); o["psramFree"] = ESP.getFreePsram();
  o["hasWardrobe"] = Store::hasResource("wardrobe.kimg");
  JsonObject r = o["resources"].to<JsonObject>();
  r["wardrobe.kimg"] = Store::hasResource("wardrobe.kimg"); r["anim_sewing.z"] = Store::hasResource("anim_sewing.z"); r["anim_computer.z"] = Store::hasResource("anim_computer.z");
  o["textItems"] = (int)(text.layouts.size());
  String s; serializeJson(d, s); return s;
}

// ---------- comandos ----------
static void handle(InMessage& m) {
  Serial.printf("[kimbao] mensaje %u tipo %u %s (%u bytes) · heap %u · PSRAM %u\n", m.id, m.kind, m.name, (unsigned)m.len, (unsigned)ESP.getFreeHeap(), (unsigned)ESP.getFreePsram());
  uint32_t now = millis(); uint8_t st = ST_OK; String reply;
  auto& c = Store::cfg();
  if (m.kind == KIND_RESOURCE) {
    if (!Store::validName(m.name)) st = ST_BAD_ARGS;
    else {
      size_t L = strlen(m.name); KimgInfo info;
      bool isKimg = L > 5 && strcmp(m.name + L - 5, ".kimg") == 0;
      Anim* an = !strcmp(m.name, "anim_sewing.z") ? &animSewing : !strcmp(m.name, "anim_computer.z") ? &animComputer : nullptr;
      if (an) {   // comprueba que el zlib descomprime exactamente al tamaño esperado antes de guardarlo
        an->unload(); uint16_t* tmp = (uint16_t*)ps_malloc(an->bytes());
        size_t n = tmp ? inflateTo(tmp, an->bytes(), m.data, m.len) : 0;
        if (tmp) free(tmp);
        Serial.printf("[kimbao] %s descomprime a %u (esperado %u)\n", m.name, (unsigned)n, (unsigned)an->bytes());
        if (n != an->bytes()) { Link::finish(m, ST_BAD_ARGS, "{\"error\":\"animacion no valida\"}"); free(m.data); return; }
      }
      if (isKimg && (!kimg_header(m.data, m.len, info) || info.w != KB_SCREEN_W || info.h != KB_SCREEN_H || !kimg_decode(m.data, m.len, fb, PIX))) {
        st = ST_BAD_ARGS; memcpy(fb, shown, PIX * 2);
      } else if (!Store::saveResource(m.name, m.data, m.len)) st = ST_FS_ERROR;
      else {
        if (isKimg) memcpy(fb, shown, PIX * 2);
        if (strcmp(m.name, "wardrobe.kimg") == 0) wardrobeDirty = true;
        if (an && (active == MODE_SEWING || active == MODE_COMPUTER)) enter(active, millis());
        reply = String("{\"stored\":\"") + m.name + "\",\"bytes\":" + m.len + "}";
      }
    }
    Link::finish(m, st, reply); free(m.data); return;
  }
  JsonDocument d;
  if (deserializeJson(d, (const char*)m.data, m.len)) { Link::finish(m, ST_BAD_JSON, ""); free(m.data); return; }
  JsonObjectConst o = d.as<JsonObjectConst>(); const char* cmd = o["cmd"] | "";
  bool remode = false;
  if (!strcmp(cmd, "HELLO") || !strcmp(cmd, "PING") || !strcmp(cmd, "GET_STATUS")) reply = statusJson();
  else if (!strcmp(cmd, "GET_TEXT")) { reply = Store::loadTextJson(); if (!reply.length()) reply = "{\"loop\":true,\"items\":[]}"; }
  else if (!strcmp(cmd, "SET_MODE")) { int md = Store::modeFromName(o["mode"] | ""); if (md < 0) st = ST_BAD_ARGS; else { c.mode = md; Store::markDirty(); remode = true; } }
  else if (!strcmp(cmd, "SET_OUTFIT")) {
    if (!o["outfit"].is<JsonObjectConst>()) st = ST_BAD_ARGS;
    else { c.outfitJson = ""; serializeJson(o["outfit"], c.outfitJson); Store::markDirty(); wardrobeDirty = true;
      if (o["show"] | false) { c.mode = MODE_WARDROBE; remode = true; } }
  }
  else if (!strcmp(cmd, "SET_TEXT")) {
    std::vector<TextItem> items; bool loop = true; String js; serializeJson(o["playlist"], js);
    if (!o["playlist"].is<JsonObjectConst>() || !Store::parseText(js.c_str(), js.length(), items, loop)) st = ST_BAD_ARGS;
    else if (!Store::saveText(js.c_str(), js.length())) st = ST_FS_ERROR;
    else { c.textLoop = loop; Store::markDirty(); text.set(items, loop); if (o["show"] | false) { c.mode = MODE_TEXT; remode = true; } }
  }
  else if (!strcmp(cmd, "SET_TEXT_COLOR") || !strcmp(cmd, "SET_BACKGROUND_COLOR") || !strcmp(cmd, "SET_TEXT_SPEED")) {
    String j = Store::loadTextJson(); JsonDocument td;
    if (!j.length() || deserializeJson(td, j) || !td["items"].is<JsonArray>()) st = ST_BAD_ARGS;
    else {
      for (JsonObject it : td["items"].as<JsonArray>()) {
        if (!strcmp(cmd, "SET_TEXT_COLOR")) it["fg"] = o["color"] | "#ffffff";
        else if (!strcmp(cmd, "SET_BACKGROUND_COLOR")) it["bg"] = o["color"] | "#000000";
        else it["speed"] = constrain((int)(o["speed"] | 5), 1, 10);
      }
      String out; serializeJson(td, out); Store::saveText(out.c_str(), out.length()); reloadText();
    }
  }
  else if (!strcmp(cmd, "SET_ANIMATION_SPEED")) { c.animSpeed = constrain((int)(o["percent"] | 100), 25, 300); Store::markDirty(); }
  else if (!strcmp(cmd, "SET_BRIGHTNESS")) { c.brightness = constrain((int)(o["value"] | 200), 5, 255); lcd.setBrightness(c.brightness); Store::markDirty(); }
  else if (!strcmp(cmd, "SET_SETTINGS")) {
    uint8_t prevMode = c.mode, prevRot = c.rotation;
    if (!o["settings"].is<JsonObjectConst>() || !Store::configFromJson(o["settings"])) st = ST_BAD_ARGS;
    lcd.setBrightness(c.brightness);
    if (c.rotation != prevRot) { lcd.setRotation(c.rotation); present(true); }
    if (c.mode != prevMode) remode = true;
    if (o["settings"]["textLoop"].is<bool>()) reloadText();
  }
  else if (!strcmp(cmd, "SAVE_CONFIG")) Store::saveNow();
  else if (!strcmp(cmd, "RESET_CONFIG")) {
    Store::factoryReset(); lcd.setBrightness(Store::cfg().brightness); lcd.setRotation(Store::cfg().rotation); reloadText(); wardrobeDirty = true; remode = true;
  }
  else if (!strcmp(cmd, "LIST_RES")) { JsonDocument r; Store::listResources(r["files"].to<JsonArray>()); serializeJson(r, reply); }
  else if (!strcmp(cmd, "DELETE_RES")) { if (!Store::deleteResource(o["name"] | "")) st = ST_FS_ERROR; else wardrobeDirty = true; }
  else st = ST_UNKNOWN_CMD;
  if (remode) applyMode(now);
  if (st == ST_OK && !reply.length() && strcmp(cmd, "GET_TEXT")) reply = statusJson();   // toda respuesta OK lleva el estado real
  Link::finish(m, st, reply);
  free(m.data);
}

// ---------- botones (sin móvil): GPIO14 = siguiente modo, BOOT = brillo ----------
static void buttons(uint32_t now) {
  static bool p14 = true, p0 = true; static uint32_t t14 = 0, t0 = 0;
  bool b14 = digitalRead(PIN_BUTTON_2), b0 = digitalRead(PIN_BUTTON_1);
  auto& c = Store::cfg();
  if (!b14 && p14 && now - t14 > 250) { t14 = now; c.mode = (c.mode + 1) % MODE_COUNT; Store::markDirty(); applyMode(now); Link::event(statusJson()); }
  if (!b0 && p0 && now - t0 > 250) { t0 = now; static const uint8_t lv[] = {40, 100, 170, 255}; int i = 0; while (i < 4 && lv[i] <= c.brightness) i++; c.brightness = lv[i % 4]; lcd.setBrightness(c.brightness); Store::markDirty(); Link::event(statusJson()); }
  p14 = b14; p0 = b0;
}

void setup() {
  pinMode(PIN_POWER_ON, OUTPUT); digitalWrite(PIN_POWER_ON, HIGH);   // alimentación de la pantalla con batería
  pinMode(PIN_BUTTON_1, INPUT_PULLUP); pinMode(PIN_BUTTON_2, INPUT_PULLUP);
  Serial.begin(115200);
  Serial.printf("[kimbao] arranque fw %s · PSRAM %u bytes libres\n", FW_VERSION, (unsigned)ESP.getFreePsram());
  fb = (uint16_t*)ps_malloc(PIX * 2); shown = (uint16_t*)ps_malloc(PIX * 2);
  if (!fb || !shown) {   // sin PSRAM no hay búferes: avisar en pantalla en vez de colgarse
    Serial.println("[kimbao] ERROR: no hay PSRAM. Compila con board lilygo-t-display-s3 y memory_type qio_opi");
    lcd.init(); lcd.setRotation(1); lcd.setBrightness(200); lcd.fillScreen(0xF81F);
    lcd.setTextColor(0xFFFF); lcd.setTextSize(2); lcd.setCursor(10, 60); lcd.print("KIMBAO.exe: falta PSRAM");
    lcd.setTextSize(1); lcd.setCursor(10, 95); lcd.print("Activa PSRAM OPI (qio_opi) al compilar");
    while (true) delay(1000);
  }
  canvas = {fb, KB_SCREEN_W, KB_SCREEN_H};
  Store::begin();
  Serial.printf("[kimbao] LittleFS %u/%u bytes · modo guardado %s\n", (unsigned)Store::fsUsed(), (unsigned)Store::fsTotal(), KMODE_NAMES[Store::cfg().mode % MODE_COUNT]);
  lcd.init(); lcd.setRotation(Store::cfg().rotation); lcd.setBrightness(Store::cfg().brightness);
  memset(shown, 0, PIX * 2);
  notice("\xC2\xA1Hola!", "Cargando...");   // primera imagen inmediata (nunca pantalla negra)
  randomSeed(esp_random());
  reloadText();
  Serial.println("[kimbao] textos cargados");
  Link::begin();                       // Bluetooth antes que nada pesado: la placa siempre se puede encontrar
  Serial.println("[kimbao] Bluetooth anunciando KIMBAO.exe");
  applyMode(millis());                 // último modo guardado
  Serial.printf("[kimbao] mostrando %s\n", active < MODE_COUNT ? KMODE_NAMES[active] : "?");
}

void loop() {
  uint32_t now = millis();
  InMessage m; if (Link::poll(m)) handle(m);
  bool disc = Link::justDisconnected();
  if (disc && noticeL1) notice(noticeL1, noticeL2);
  if (disc) {
    auto& c = Store::cfg();
    if (c.idleMode != IDLE_KEEP && c.idleMode != c.mode) { c.mode = c.idleMode; Store::markDirty(); applyMode(now); }
  }
  if (Link::justConnected() && noticeL1) notice(noticeL1, noticeL2);
  buttons(now);
  modeTick(now);
  Store::tick();
  delay(1);
}
