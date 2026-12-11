#include "textfx.h"
#include <math.h>

static const int MARGIN = 8;
static inline uint32_t scrollPxS(int L) { return 12 * L; }
static inline uint32_t typeCps(int L) { return 2 * L; }
static inline uint32_t lettersCps(int L) { return 3 * L; }
static inline uint32_t blinkPeriod(int L) { return max(600, 3200 - 260 * L); }
static inline uint32_t revealMs(int L) { return max(250, 1300 - 100 * L); }

uint16_t rgb565FromHex(const char* hex) {
  if (!hex) return 0; if (*hex == '#') hex++;
  uint32_t n = strtoul(hex, nullptr, 16);
  return (((n >> 16) & 0xF8) << 8) | (((n >> 8) & 0xFC) << 3) | ((n & 0xFF) >> 3);
}
uint16_t lerp565(uint16_t a, uint16_t b, float k) {
  int ar = (a >> 11) & 31, ag = (a >> 5) & 63, ab = a & 31, br = (b >> 11) & 31, bg = (b >> 5) & 63, bb = b & 31;
  int r = ar + (int)floorf((br - ar) * k + 0.5f), g = ag + (int)floorf((bg - ag) * k + 0.5f), bl = ab + (int)floorf((bb - ab) * k + 0.5f);
  return (r << 11) | (g << 5) | bl;
}
uint8_t fontIndex(const char* id) {
  for (uint8_t i = 0; i < KFONT_COUNT; i++) if (id && strcmp(KFONTS[i].id, id) == 0) return i;
  return 0;
}

static const KGlyph* findGlyph(const KFont& f, uint32_t cp) {
  int lo = 0, hi = f.count - 1;
  while (lo <= hi) { int m = (lo + hi) / 2; if (f.glyphs[m].cp == cp) return &f.glyphs[m]; if (f.glyphs[m].cp < cp) lo = m + 1; else hi = m - 1; }
  return cp == '?' ? &f.glyphs[0] : findGlyph(f, '?');
}
static int textWidth(const KFont& f, const std::vector<uint32_t>& cps, int s) { int w = 0; for (auto cp : cps) w += findGlyph(f, cp)->adv * s; return w; }
static void drawGlyph(Canvas565& fb, const KFont& f, uint32_t cp, int x, int y, int s, uint16_t c) {
  const KGlyph* g = findGlyph(f, cp);
  for (int r = 0; r < f.h; r++) { uint32_t bits = f.rows[g->off + r]; int cx = 0; while (bits) { if (bits & 1) fb.rect(x + cx * s, y + r * s, s, s, c); bits >>= 1; cx++; } }
}

static std::vector<uint32_t> utf8(const String& s) {
  std::vector<uint32_t> out; const uint8_t* p = (const uint8_t*)s.c_str();
  while (*p) {
    uint32_t c = *p++; int extra = 0;
    if (c >= 0xF0) { c &= 0x07; extra = 3; } else if (c >= 0xE0) { c &= 0x0F; extra = 2; } else if (c >= 0xC0) { c &= 0x1F; extra = 1; }
    while (extra-- && (*p & 0xC0) == 0x80) c = (c << 6) | (*p++ & 0x3F);
    if (c == '\r') continue; out.push_back(c);
  }
  return out;
}

static std::vector<std::vector<uint32_t>> wrap(const KFont& f, const std::vector<uint32_t>& cps, int s, int maxW) {
  std::vector<std::vector<uint32_t>> lines; std::vector<uint32_t> line, word;
  auto flushWord = [&]() {
    if (word.empty()) return;
    std::vector<uint32_t> cand = line; if (!cand.empty()) cand.push_back(32); cand.insert(cand.end(), word.begin(), word.end());
    if (textWidth(f, cand, s) <= maxW) line = cand;
    else {
      if (!line.empty()) { lines.push_back(line); line.clear(); }
      std::vector<uint32_t> piece;
      for (auto cp : word) {
        std::vector<uint32_t> t = piece; t.push_back(cp);
        if (!piece.empty() && textWidth(f, t, s) > maxW) { lines.push_back(piece); piece.clear(); }
        piece.push_back(cp);
      }
      line = piece;
    }
    word.clear();
  };
  for (auto cp : cps) {
    if (cp == 10) { flushWord(); lines.push_back(line); line.clear(); continue; }
    if (cp == 32) flushWord(); else word.push_back(cp);
  }
  flushWord(); if (!line.empty() || lines.empty()) lines.push_back(line);
  return lines;
}

void layoutItem(const TextItem& in, TextLayout& L) {
  L = TextLayout(); L.it = in; const KFont& f = KFONTS[in.font]; int s = in.size;
  auto cps = utf8(in.text);
  if (in.effect == FX_SCROLL) {
    L.scroll = true; for (auto& c : cps) if (c == 10) c = 32; L.cps = cps;
    L.tw = textWidth(f, cps, s); L.y = (KB_SCREEN_H - f.h * s) / 2;
    uint32_t pass = (uint32_t)ceil((KB_SCREEN_W + L.tw) * 1000.0 / scrollPxS(in.speed));
    L.total = max(in.dur, pass); return;
  }
  auto lines = wrap(f, cps, s, KB_SCREEN_W - 2 * MARGIN);
  int lineH = (f.h + 2) * s, blockH = (int)lines.size() * lineH - 2 * s, y0 = (int)floor((KB_SCREEN_H - blockH) / 2.0);
  for (size_t li = 0; li < lines.size(); li++) {
    int x = (int)floor((KB_SCREEN_W - textWidth(f, lines[li], s)) / 2.0), y = y0 + (int)li * lineH;
    for (auto cp : lines[li]) { L.placed.push_back({cp, (int16_t)x, (int16_t)y}); x += findGlyph(f, cp)->adv * s; }
  }
  size_t n = L.placed.size(); L.total = in.dur;
  if (in.effect == FX_TYPEWRITER) L.total = max(in.dur, (uint32_t)ceil(n * 1000.0 / typeCps(in.speed)) + 1500);
  if (in.effect == FX_LETTERS) L.total = max(in.dur, (uint32_t)ceil(n * 1000.0 / lettersCps(in.speed)) + 1500);
  std::vector<uint16_t> order(n); for (size_t i = 0; i < n; i++) order[i] = i;
  uint32_t x = (uint32_t)(n * 31 + 7);
  for (int i = (int)n - 1; i > 0; i--) { x = (x * 1103515245u + 12345u) & 0x7fffffffu; uint32_t j = x % (i + 1); std::swap(order[i], order[j]); }
  L.rank.assign(n, 0); for (size_t r = 0; r < n; r++) L.rank[order[r]] = r;
}

void renderItem(Canvas565& fb, const TextLayout& L, uint32_t t) {
  const TextItem& it = L.it; const KFont& f = KFONTS[it.font]; int s = it.size;
  fb.fill(it.bg);
  if (L.scroll) {
    uint32_t span = KB_SCREEN_W + L.tw; int off = (uint32_t)((uint64_t)t * scrollPxS(it.speed) / 1000) % span;
    int x = KB_SCREEN_W - off;
    for (auto cp : L.cps) { int adv = findGlyph(f, cp)->adv * s; if (x + adv > 0 && x < KB_SCREEN_W) drawGlyph(fb, f, cp, x, L.y, s, it.fg); x += adv; }
    return;
  }
  uint16_t color = it.fg; size_t visible = L.placed.size(); bool useRank = false;
  if (it.effect == FX_TYPEWRITER) visible = min(L.placed.size(), (size_t)((uint64_t)t * typeCps(it.speed) / 1000));
  if (it.effect == FX_LETTERS) { visible = (size_t)((uint64_t)t * lettersCps(it.speed) / 1000); useRank = true; }
  if (it.effect == FX_BLINK) {
    uint32_t P = blinkPeriod(it.speed); float ph = (float)(t % P) / P;
    color = lerp565(it.fg, it.bg, 0.85f * (1 - cosf(2 * PI * ph)) / 2);
  }
  for (size_t i = 0; i < L.placed.size(); i++)
    if (useRank ? L.rank[i] < visible : i < visible) drawGlyph(fb, f, L.placed[i].cp, L.placed[i].x, L.placed[i].y, s, color);
  if (it.effect == FX_TYPEWRITER && (t / 400) % 2 == 0) {
    int cx, cy;
    if (visible > 0) { auto& g = L.placed[visible - 1]; cx = g.x + findGlyph(f, g.cp)->adv * s; cy = g.y; }
    else if (!L.placed.empty()) { cx = L.placed[0].x; cy = L.placed[0].y; } else { cx = MARGIN; cy = (KB_SCREEN_H - f.h * s) / 2; }
    fb.rect(cx, cy + (f.h - 1) * s, max(2, 4 * s), s, it.fg);
  }
  if (it.effect == FX_ALTERNATE) {
    float p = min(1.0f, (float)t / revealMs(it.speed)); int open = (int)floorf(p * 16);
    if (open < 16) for (int sx = 0; sx < KB_SCREEN_W; sx += 16) fb.rect(sx + open, 0, 16 - open, KB_SCREEN_H, it.bg);
  }
}

void TextPlayer::set(const std::vector<TextItem>& items, bool loopFlag) {
  layouts.clear(); loop = loopFlag;
  if (items.empty()) { TextItem d; d.text = "KIMBAO.exe \xE2\x99\xA5"; d.effect = FX_STATIC; layouts.emplace_back(); layoutItem(d, layouts.back()); }
  for (auto& it : items) { layouts.emplace_back(); layoutItem(it, layouts.back()); }
  restart();
}
void TextPlayer::render(Canvas565& fb, uint32_t now) {
  if (!started) { t0 = now; started = true; }
  uint32_t t = now - t0;
  while (t >= layouts[idx].total && (loop || idx < layouts.size() - 1)) {
    t0 += layouts[idx].total; t -= layouts[idx].total; idx = (idx + 1) % layouts.size();
  }
  renderItem(fb, layouts[idx], t);
}

int stringWidth(const char* s, uint8_t font, int sz) { return textWidth(KFONTS[font], utf8(String(s)), sz); }
void drawString(Canvas565& fb, const char* s, uint8_t font, int x, int y, int sz, uint16_t color) {
  const KFont& f = KFONTS[font];
  for (auto cp : utf8(String(s))) { drawGlyph(fb, f, cp, x, y, sz, color); x += findGlyph(f, cp)->adv * sz; }
}
