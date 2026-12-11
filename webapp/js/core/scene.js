// Composición de la pantalla del Armario (320×170) a partir del catálogo por capas.
// Se ejecuta en el móvil; el resultado se envía a la LilyGO como KIMG, así cualquier prenda
// nueva (PNG + entrada en manifest.json) funciona sin tocar el firmware.
import { W, H, rgb565, getFont, codepoints, drawText, textWidth } from './kfb.js';

export const PAL = {
  bg: rgb565('#f9cce9'), floorA: rgb565('#f4b6da'), floorB: rgb565('#fbd9ee'),
  title: rgb565('#d82b91'), titleHi: rgb565('#f06cb8'), white: 0xFFFF, ink: rgb565('#81205d'),
  panel: rgb565('#fff0f8'), border: rgb565('#e34a9f'), shadowBtn: rgb565('#9c1d64'), soft: rgb565('#f7a8d4'),
};

function bevelBox(fb, x, y, w, h, face) {
  fb.rect(x, y, w, h, face);
  fb.rect(x, y, w, 1, PAL.white); fb.rect(x, y, 1, h, PAL.white);
  fb.rect(x, y + h - 1, w, 1, PAL.shadowBtn); fb.rect(x + w - 1, y, 1, h, PAL.shadowBtn);
}

// layers: [{rgba, w, h}] ya ordenadas según manifest.layer_order
export function renderWardrobe(fb, manifest, layers, labels) {
  const f1 = getFont('clasica');
  fb.fill(PAL.bg);
  // suelo de cuadros
  for (let y = 132; y < H; y += 8) for (let x = 0; x < W; x += 8) fb.rect(x, y, 8, 8, ((x + y) >> 3) & 1 ? PAL.floorA : PAL.floorB);
  // barra de título estilo XP rosa
  fb.rect(0, 0, W, 16, PAL.title); fb.rect(0, 0, W, 2, PAL.titleHi);
  drawText(fb, f1, codepoints('♥ KIMBAO.exe'), 6, 4, 1, PAL.white);
  [['_', 284], ['□', 296], ['x', 308]].forEach(([c, x]) => {
    bevelBox(fb, x - 1, 3, 11, 11, c === 'x' ? rgb565('#ff5fa8') : PAL.soft);
    if (c !== '□') drawText(fb, f1, codepoints(c), x + 2, 4, 1, PAL.ink);
  });
  fb.rect(296, 6, 6, 5, PAL.ink); fb.rect(297, 7, 4, 3, PAL.soft); // icono maximizar
  // muñeca + prendas, mismas coordenadas para todas las capas
  const d = manifest.display || { sprite_x: 15, sprite_y: 20 };
  for (const L of layers) fb.blitRGBA(L.rgba, L.w, L.h, d.sprite_x, d.sprite_y);
  // panel "Mi armario"
  const px = 126, py = 24, pw = 186, ph = 132;
  fb.rect(px - 1, py - 1, pw + 2, ph + 2, PAL.border); fb.rect(px, py, pw, ph, PAL.panel);
  fb.rect(px, py, pw, 18, PAL.soft);
  drawText(fb, f1, codepoints('MI ARMARIO ♥'), px + Math.floor((pw - textWidth(f1, codepoints('MI ARMARIO ♥'), 2)) / 2), py + 2, 2, PAL.ink);
  let y = py + 26;
  for (const lb of labels.slice(0, 6)) {
    drawText(fb, f1, codepoints('★'), px + 8, y, 1, PAL.border);
    let txt = lb; while (textWidth(f1, codepoints(txt), 1) > pw - 26 && txt.length > 1) txt = txt.slice(0, -1);
    drawText(fb, f1, codepoints(txt), px + 18, y, 1, PAL.ink);
    y += 15;
  }
  drawText(fb, f1, codepoints('♥ ✦ ★ ✦ ♥'), px + Math.floor((pw - textWidth(f1, codepoints('♥ ✦ ★ ✦ ♥'), 1)) / 2), py + ph - 12, 1, PAL.border);
}

export function outfitLayers(manifest, outfit) {
  const out = [{ key: manifest.base, category: 'body' }];
  for (const cat of manifest.layer_order.slice(1)) {
    const it = manifest.items.find(i => i.id === outfit[cat] && i.category === cat);
    if (it) out.push({ key: it.file, category: cat, item: it });
  }
  return out;
}
