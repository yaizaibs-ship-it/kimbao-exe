// KIMG v1 (RGB565 + PackBits 16 bits) y CRC-32 — espejo exacto de webapp/js/core/krle.js
#pragma once
#include <stdint.h>
#include <stddef.h>

static inline uint32_t kb_crc32_update(uint32_t c, const uint8_t* p, size_t n) {
  static uint32_t T[256]; static bool init = false;
  if (!init) { for (uint32_t i = 0; i < 256; i++) { uint32_t x = i; for (int k = 0; k < 8; k++) x = (x & 1) ? 0xEDB88320u ^ (x >> 1) : x >> 1; T[i] = x; } init = true; }
  c = ~c; while (n--) c = T[(c ^ *p++) & 255] ^ (c >> 8); return ~c;
}
static inline uint32_t kb_crc32(const uint8_t* p, size_t n) { return kb_crc32_update(0, p, n); }

struct KimgInfo { uint16_t w, h; };
static inline bool kimg_header(const uint8_t* b, size_t n, KimgInfo& info) {
  if (n < 12 || b[0] != 'K' || b[1] != 'I' || b[2] != 'M' || b[3] != 'G' || b[4] != 1) return false;
  info.w = b[6] | (b[7] << 8); info.h = b[8] | (b[9] << 8); return info.w && info.h;
}
// Decodifica a un búfer de w*h píxeles. Devuelve false si el flujo está corrupto.
static inline bool kimg_decode(const uint8_t* b, size_t n, uint16_t* out, size_t outPixels) {
  KimgInfo info; if (!kimg_header(b, n, info) || (size_t)info.w * info.h != outPixels) return false;
  size_t p = 12, o = 0;
  while (o < outPixels) {
    if (p >= n) return false;
    uint8_t c = b[p++];
    if (c & 0x80) {
      if (p + 2 > n) return false;
      uint16_t v = b[p] | (b[p + 1] << 8); p += 2; size_t r = (c & 0x7F) + 1;
      if (o + r > outPixels) return false; while (r--) out[o++] = v;
    } else {
      size_t r = c + 1; if (p + 2 * r > n || o + r > outPixels) return false;
      while (r--) { out[o++] = b[p] | (b[p + 1] << 8); p += 2; }
    }
  }
  return true;
}
