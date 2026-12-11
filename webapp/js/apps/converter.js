// Conversor.exe — imágenes a RGB565: .kimg (comprimido), .bin (RGB565 crudo) y .h (C para el firmware).
// Sin suavizado: escalado por vecino más cercano, como exige el pixel art.
import { FB } from '../core/kfb.js';
import { encodeKIMG, crc32 } from '../core/krle.js';
import { app, onDevice, toast } from '../app.js';

export class ConverterApp {
  constructor(el) {
    this.el = el;
    el.innerHTML = `
      <p class="hint">Convierte cualquier PNG/GIF/JPG al formato de la pantalla (RGB565). Para la placa usa 320×170; para prendas, 96×144 con transparencia.</p>
      <label class="row"><span>Imagen</span><input type="file" accept="image/*" class="cv-file"></label>
      <label class="row"><span>Tamaño</span><select class="cv-size"><option value="320x170">320×170 (pantalla)</option><option value="96x144">96×144 (prenda)</option><option value="orig">Original</option></select></label>
      <label class="row"><span>Encaje</span><select class="cv-fit"><option value="fit">Encajar sin deformar (escala entera)</option><option value="cover">Recortar al centro</option><option value="none">Sin escalar, centrada</option></select></label>
      <label class="row"><span>Fondo</span><input type="color" class="cv-bg" value="#f9cce9"></label>
      <div class="preview-wrap"><canvas class="cv-out" width="320" height="170"></canvas></div>
      <div class="hint cv-info"></div>
      <div class="row-btns">
        <button class="xp-btn" data-f="kimg">Descargar .kimg</button><button class="xp-btn" data-f="bin">Descargar .bin RGB565</button><button class="xp-btn" data-f="h">Descargar .h (C)</button>
        <button class="xp-btn primary" data-f="up">Enviar a la placa como imagen del armario</button>
      </div>`;
    this.q = s => el.querySelector(s);
    ['.cv-file', '.cv-size', '.cv-fit', '.cv-bg'].forEach(s => this.q(s).addEventListener('change', () => this.convert()));
    el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => this.out(b.dataset.f));
  }
  async convert() {
    const f = this.q('.cv-file').files[0]; if (!f) return;
    const im = await createImageBitmap(f);
    let [w, h] = this.q('.cv-size').value === 'orig' ? [im.width, im.height] : this.q('.cv-size').value.split('x').map(Number);
    const c = this.q('.cv-out'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const sprite = w === 96 && h === 144; g.clearRect(0, 0, w, h);
    if (!sprite) { g.fillStyle = this.q('.cv-bg').value; g.fillRect(0, 0, w, h); }
    const fit = this.q('.cv-fit').value; let k = 1;
    if (fit === 'fit') { k = Math.min(w / im.width, h / im.height); k = k >= 1 ? Math.floor(k) : 1 / Math.ceil(1 / k); }
    if (fit === 'cover') k = Math.max(w / im.width, h / im.height);
    const dw = Math.round(im.width * k), dh = Math.round(im.height * k);
    g.drawImage(im, Math.floor((w - dw) / 2), Math.floor((h - dh) / 2), dw, dh);
    const d = g.getImageData(0, 0, w, h).data; const fb = new FB(w, h); fb.fill(0); fb.blitRGBA(d, w, h, 0, 0);
    this.result = { w, h, px: fb.px, rgba: d };
    // vista previa con los colores reales RGB565
    const id = g.createImageData(w, h); fb.toImageData(id); if (sprite) for (let i = 0; i < w * h; i++) id.data[i * 4 + 3] = d[i * 4 + 3] >= 128 ? 255 : 0; g.putImageData(id, 0, 0);
    const kimg = encodeKIMG(fb.px, w, h);
    this.q('.cv-info').textContent = `${w}×${h} · RGB565 ${(w * h * 2 / 1024).toFixed(1)} KB · KIMG ${(kimg.length / 1024).toFixed(1)} KB · CRC32 ${crc32(kimg).toString(16).padStart(8, '0')}${dw !== w || dh !== h ? '' : ''}`;
    this.name = f.name.replace(/\.[^.]+$/, '').replace(/[^a-z0-9_-]/gi, '_').toLowerCase() || 'imagen';
  }
  dl(name, data, type = 'application/octet-stream') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
  async out(fmt) {
    const r = this.result; if (!r) { toast('Elige una imagen primero'); return; }
    if (fmt === 'kimg') this.dl(this.name + '.kimg', encodeKIMG(r.px, r.w, r.h));
    if (fmt === 'bin') this.dl(this.name + '.bin', new Uint8Array(r.px.buffer.slice(0)));
    if (fmt === 'h') {
      const id = this.name.replace(/^[^a-z_]/i, '_'); let s = `// ${this.name}: ${r.w}x${r.h} RGB565 (generado con KIMBAO Conversor.exe)\n#pragma once\n#include <stdint.h>\nconst uint16_t ${id}_w = ${r.w}, ${id}_h = ${r.h};\nconst uint16_t ${id}[${r.w * r.h}] = {\n`;
      for (let i = 0; i < r.px.length; i++) s += '0x' + r.px[i].toString(16).padStart(4, '0').toUpperCase() + (i % 16 === 15 ? ',\n' : ',');
      this.dl(this.name + '.h', s + '};\n', 'text/plain');
    }
    if (fmt === 'up') {
      if (r.w !== 320 || r.h !== 170) { toast('Para la placa la imagen debe ser 320×170'); return; }
      const kimg = encodeKIMG(r.px, 320, 170);
      const res = await onDevice('Enviar imagen', async () => { const u = await app.link.upload('wardrobe.kimg', kimg); return u.status ? u : app.link.command({ cmd: 'SET_MODE', mode: 'WARDROBE' }); });
      if (res.ok) toast('Imagen enviada: se ve en el modo Armario');
    }
  }
}
