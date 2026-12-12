// Motor de texto en bucle — especificación compartida con firmware/src/textfx.cpp.
// Cualquier cambio aquí debe replicarse allí (mismas fórmulas, mismos enteros).
import { W, H, rgb565, lerp565, getFont, codepoints, textWidth, drawText, drawGlyph, glyph, wrap } from './kfb.js';

export const EFFECTS = [
  { id: 'static', label: 'Texto estático' },
  { id: 'scroll', label: 'Desplazamiento horizontal' },
  { id: 'typewriter', label: 'Máquina de escribir' },
  { id: 'letters', label: 'Aparición letra por letra' },
  { id: 'blink', label: 'Parpadeo suave' },
  { id: 'alternate', label: 'Alternancia entre frases' },
];
export const DEFAULT_ITEM = { text: '¡Hola! ♥', fg: '#ffffff', bg: '#e8409c', font: 'clasica', size: 3, effect: 'scroll', speed: 5, dur: 4000 };
export const MARGIN = 8;

// velocidad 1..10 → magnitudes por efecto
export const scrollPxS = L => 15 * L;
export const typeCps = L => 2 * L;
export const lettersCps = L => 3 * L;
export const blinkPeriod = L => Math.max(600, 3200 - 260 * L);
export const revealMs = L => Math.max(250, 1300 - 100 * L);

function clampItem(it) {
  return {
    text: String(it.text ?? ''), fg: rgb565(it.fg || '#ffffff'), bg: rgb565(it.bg || '#000000'),
    font: getFont(it.font), size: Math.min(6, Math.max(1, it.size | 0 || 1)),
    effect: EFFECTS.some(e => e.id === it.effect) ? it.effect : 'static',
    speed: Math.min(10, Math.max(1, it.speed | 0 || 5)), dur: Math.min(60000, Math.max(500, it.dur | 0 || 3000)),
  };
}

// Prepara una frase: líneas, posiciones y duración real
export function layoutItem(raw) {
  const it = clampItem(raw);
  const cps = codepoints(it.text.replace(/\r/g, ''));
  const f = it.font; let s=it.size=[0,1,2,4,8,14,20][it.size];
  if (it.effect === 'scroll') {
    const flat = cps.map(c => (c === 10 ? 32 : c));
    const tw = textWidth(f, flat, s);
    const passMs = Math.ceil((W + tw) * 1000 / scrollPxS(it.speed));
    return { it, scroll: true, cps: flat, tw, y: Math.floor((H - f.h * s) / 2), total: Math.max(it.dur, passMs) };
  }
  let lines = wrap(f, cps, s, W - 2 * MARGIN);
  while(s>1 && (lines.length*(f.h+2)-2)*s>H) lines=wrap(f,cps,--s,W-2*MARGIN);
  it.size=s;
  const lineH = (f.h + 2) * s;
  const blockH = lines.length * lineH - 2 * s;
  const y0 = Math.floor((H - blockH) / 2);
  const placed = []; // [{cp,x,y}] en orden de lectura
  lines.forEach((ln, li) => {
    let x = Math.floor((W - textWidth(f, ln, s)) / 2); const y = y0 + li * lineH;
    for (const cp of ln) { placed.push({ cp, x, y }); x += glyph(f, cp)[1] * s; }
  });
  let total = it.dur;
  const nChars = placed.length;
  if (it.effect === 'typewriter') total = Math.max(it.dur, Math.ceil(nChars * 1000 / typeCps(it.speed)) + 1500);
  if (it.effect === 'letters') total = Math.max(it.dur, Math.ceil(nChars * 1000 / lettersCps(it.speed)) + 1500);
  // orden pseudoaleatorio determinista para 'letters' (LCG igual que en C)
  const order = placed.map((_, i) => i); let x = (nChars * 31 + 7) >>> 0;
  for (let i = nChars - 1; i > 0; i--) { x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff; const j = x % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  const rank = new Array(nChars); order.forEach((idx, r) => { rank[idx] = r; });
  return { it, scroll: false, placed, rank, total };
}

// Dibuja la frase en el instante t (ms desde que empezó)
export function renderItem(fb, L, t) {
  const { it } = L; const f = it.font, s = it.size;
  fb.fill(it.bg);
  if (L.scroll) {
    const span = W + L.tw;
    const off = Math.floor(t * scrollPxS(it.speed) / 1000) % span;
    drawText(fb, f, L.cps, W - off, L.y, s, it.fg);
    return;
  }
  let color = it.fg, visible = L.placed.length, useRank = false;
  if (it.effect === 'typewriter') visible = Math.min(L.placed.length, Math.floor(t * typeCps(it.speed) / 1000));
  if (it.effect === 'letters') { visible = Math.floor(t * lettersCps(it.speed) / 1000); useRank = true; }
  if (it.effect === 'blink') {
    const P = blinkPeriod(it.speed); const ph = (t % P) / P;
    color = lerp565(it.fg, it.bg, 0.85 * (1 - Math.cos(2 * Math.PI * ph)) / 2);
  }
  L.placed.forEach((g, i) => {
    if (useRank ? L.rank[i] < visible : i < visible) drawGlyph(fb, f, g.cp, g.x, g.y, s, color);
  });
  if (it.effect === 'typewriter' && Math.floor(t / 400) % 2 === 0) {
    let cx, cy;
    if (visible > 0) { const g = L.placed[visible - 1]; cx = g.x + glyph(f, g.cp)[1] * s; cy = g.y; }
    else if (L.placed.length) { cx = L.placed[0].x; cy = L.placed[0].y; } else { cx = MARGIN; cy = Math.floor((H - f.h * s) / 2); }
    fb.rect(cx, cy + (f.h - 1) * s, Math.max(2, 4 * s), s, it.fg);
  }
  if (it.effect === 'alternate') {
    const p = Math.min(1, t / revealMs(it.speed)); const open = Math.floor(p * 16);
    if (open < 16) for (let sx = 0; sx < W; sx += 16) fb.rect(sx + open, 0, 16 - open, H, it.bg);
  }
}

// Lista de reproducción completa: {loop, items:[...]}
export class TextPlayer {
  constructor(playlist) { this.set(playlist); }
  set(pl) {
    const items = (pl && pl.items && pl.items.length) ? pl.items : [{ ...DEFAULT_ITEM, text: 'KIMBAO.exe ♥', effect: 'static' }];
    this.loop = pl ? pl.loop !== false : true;
    this.layouts = items.map(layoutItem); this.idx = 0; this.t0 = null;
  }
  render(fb, now) {
    if (this.t0 === null) this.t0 = now;
    let t = now - this.t0; let L = this.layouts[this.idx];
    while (t >= L.total && (this.loop || this.idx < this.layouts.length - 1)) {
      this.t0 += L.total; t -= L.total;
      this.idx = (this.idx + 1) % this.layouts.length; L = this.layouts[this.idx];
    }
    renderItem(fb, L, t);
  }
}
