// KIMBAO.exe — framebuffer RGB565 320×170 compartido por la previsualización y el codificador.
// Las mismas reglas de dibujo existen en firmware/src/textfx.cpp para que el móvil y la LilyGO
// muestren exactamente los mismos píxeles.
import { FONT_DATA } from '../fonts.js';

export const W = 320, H = 170;

export function rgb565(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return (((n >> 16) & 0xF8) << 8) | (((n >> 8) & 0xFC) << 3) | ((n & 0xFF) >> 3);
}
export function rgbFrom565(v) {
  const r = (v >> 11) & 31, g = (v >> 5) & 63, b = v & 31;
  return [(r << 3) | (r >> 2), (g << 2) | (g >> 4), (b << 3) | (b >> 2)];
}
export function hexFrom565(v) {
  return '#' + rgbFrom565(v).map(c => c.toString(16).padStart(2, '0')).join('');
}
// Mezcla en componentes 565 (idéntica al firmware: lerp565)
export function lerp565(a, b, k) {
  const ar = (a >> 11) & 31, ag = (a >> 5) & 63, ab = a & 31;
  const br = (b >> 11) & 31, bg = (b >> 5) & 63, bb = b & 31;
  const r = ar + Math.round((br - ar) * k), g = ag + Math.round((bg - ag) * k), bl = ab + Math.round((bb - ab) * k);
  return (r << 11) | (g << 5) | bl;
}

export class FB {
  constructor(w = W, h = H) { this.w = w; this.h = h; this.px = new Uint16Array(w * h); }
  fill(c) { this.px.fill(c); }
  rect(x, y, w, h, c) {
    const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(this.w, x + w), y1 = Math.min(this.h, y + h);
    for (let yy = y0; yy < y1; yy++) this.px.fill(c, yy * this.w + x0, yy * this.w + x1);
  }
  // RGBA (Uint8ClampedArray) con alfa binaria (>=128 opaco), sin escalado ni suavizado
  blitRGBA(rgba, sw, sh, dx, dy) {
    for (let y = 0; y < sh; y++) {
      const ty = dy + y; if (ty < 0 || ty >= this.h) continue;
      for (let x = 0; x < sw; x++) {
        const tx = dx + x; if (tx < 0 || tx >= this.w) continue;
        const i = (y * sw + x) * 4;
        if (rgba[i + 3] >= 128) this.px[ty * this.w + tx] = ((rgba[i] & 0xF8) << 8) | ((rgba[i + 1] & 0xFC) << 3) | (rgba[i + 2] >> 3);
      }
    }
  }
  toImageData(imgData) {
    const d = imgData.data;
    for (let i = 0; i < this.px.length; i++) {
      const [r, g, b] = rgbFrom565(this.px[i]);
      d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255;
    }
    return imgData;
  }
}

// ---------- texto pixel ----------
const FONTS = {};
for (const f of FONT_DATA.fonts) FONTS[f.id] = f;
export const FONT_LIST = FONT_DATA.fonts.map(f => ({ id: f.id, label: f.label, h: f.h }));
export const ICONS = FONT_DATA.icons; // { '♥': 0x2665, ... }

export function getFont(id) { return FONTS[id] || FONTS.clasica; }
export function codepoints(str) { return Array.from(str || '').map(c => c.codePointAt(0)); }
export function glyph(font, cp) { return font.glyphs[cp] || font.glyphs[63]; } // '?' si no existe
export function textWidth(font, cps, s) { let w = 0; for (const cp of cps) w += glyph(font, cp)[1] * s; return w; }

export function drawGlyph(fb, font, cp, x, y, s, color) {
  const [, , rows] = glyph(font, cp);
  for (let r = 0; r < rows.length; r++) {
    let bits = rows[r]; let cx = 0;
    while (bits) { if (bits & 1) fb.rect(x + cx * s, y + r * s, s, s, color); bits >>>= 1; cx++; }
  }
}
export function drawText(fb, font, cps, x, y, s, color) {
  for (const cp of cps) { drawGlyph(fb, font, cp, x, y, s, color); x += glyph(font, cp)[1] * s; }
  return x;
}

// Ajuste de líneas (idéntico al firmware): palabras separadas por espacios, corte por carácter si no caben.
export function wrap(font, cps, s, maxW) {
  const lines = []; let line = []; let word = [];
  const flushWord = () => {
    if (!word.length) return;
    const cand = line.length ? [...line, 32, ...word] : word;
    if (textWidth(font, cand, s) <= maxW) { line = cand; }
    else {
      if (line.length) { lines.push(line); line = []; }
      let piece = [];
      for (const cp of word) {
        if (piece.length && textWidth(font, [...piece, cp], s) > maxW) { lines.push(piece); piece = []; }
        piece.push(cp);
      }
      line = piece;
    }
    word = [];
  };
  for (const cp of cps) {
    if (cp === 10) { flushWord(); lines.push(line); line = []; continue; }
    if (cp === 32) flushWord(); else word.push(cp);
  }
  flushWord(); if (line.length || !lines.length) lines.push(line);
  return lines;
}
