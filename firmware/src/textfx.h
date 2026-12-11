// Motor de texto en bucle — espejo de webapp/js/core/textfx.js
#pragma once
#include <Arduino.h>
#include <vector>
#include "fonts_data.h"
#include "protocol_gen.h"

struct Canvas565 {
  uint16_t* px; int w, h;
  void fill(uint16_t c) { for (int i = 0; i < w * h; i++) px[i] = c; }
  void rect(int x, int y, int rw, int rh, uint16_t c) {
    int x0 = max(0, x), y0 = max(0, y), x1 = min(w, x + rw), y1 = min(h, y + rh);
    for (int yy = y0; yy < y1; yy++) { uint16_t* p = px + yy * w; for (int xx = x0; xx < x1; xx++) p[xx] = c; }
  }
};

struct TextItem {
  String text; uint16_t fg = 0xFFFF, bg = 0xE213; uint8_t font = 0, size = 3; KEffect effect = FX_SCROLL;
  uint8_t speed = 5; uint32_t dur = 4000;
};
struct Placed { uint32_t cp; int16_t x, y; };

struct TextLayout {
  TextItem it; bool scroll = false; std::vector<uint32_t> cps; int tw = 0, y = 0;
  std::vector<Placed> placed; std::vector<uint16_t> rank; uint32_t total = 0;
};

uint16_t rgb565FromHex(const char* hex);
uint16_t lerp565(uint16_t a, uint16_t b, float k);
uint8_t fontIndex(const char* id);
void layoutItem(const TextItem& it, TextLayout& L);
void renderItem(Canvas565& fb, const TextLayout& L, uint32_t t);
int stringWidth(const char* utf8, uint8_t font, int s);
void drawString(Canvas565& fb, const char* utf8, uint8_t font, int x, int y, int s, uint16_t color);

class TextPlayer {
public:
  std::vector<TextLayout> layouts; bool loop = true; size_t idx = 0; uint32_t t0 = 0; bool started = false;
  void set(const std::vector<TextItem>& items, bool loopFlag);
  void restart() { started = false; idx = 0; }
  void render(Canvas565& fb, uint32_t now);
};
