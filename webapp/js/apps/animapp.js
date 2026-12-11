// Cosiendo.exe y Creative.exe — las animaciones originales, sin modificar, con el parpadeo cada 5–8 s
import { app, onDevice, toast, setStatusbar, restartMirror, openWindow, modeName } from '../app.js';
import { AnimPlayer } from '../core/anim.js';
import { icon } from '../ui/icons.js';

const INFO = {
  SEWING: { t: 'La muñeca cose en su habitación: manos, máquina y tela en movimiento.', ic: 'sewing' },
  COMPUTER: { t: 'La muñeca, sentada frente al ordenador retro, mira el monitor y teclea.', ic: 'computer' },
};
export class AnimApp {
  constructor(el, mode) {
    this.el = el; this.mode = mode;
    el.innerHTML = `<div class="preview-wrap"><canvas width="320" height="170" aria-label="${INFO[mode].t}"></canvas></div>
      <p class="hint">${INFO[mode].t} Fotogramas originales a 320×170, sin reescalar; el parpadeo se inserta cada <b class="bl"></b>.</p>
      <div class="row-btns"><button class="xp-btn primary show">${icon(INFO[mode].ic, 1.5)} Mostrar en mi LilyGO</button>
      <button class="xp-btn cfg">${icon('gear', 1.5)} Velocidad y parpadeo</button></div>`;
    this.ctx = el.querySelector('canvas').getContext('2d');
    el.querySelector('.show').onclick = () => this.show();
    el.querySelector('.cfg').onclick = () => openWindow('ajustes');
    const start = () => {
      const a = app.anims[mode]; if (!a) { setTimeout(start, 200); return; }
      this.p = new AnimPlayer(a, () => app.cfg); this.p.draw(this.ctx);
      const loop = now => { if (!this.alive) return; if (this.p.tick(now)) this.p.draw(this.ctx); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    };
    this.alive = true; start(); this.info();
  }
  info() { this.el.querySelector('.bl').textContent = `${app.cfg.blinkMin}–${app.cfg.blinkMax} s`; setStatusbar(this.el, `Velocidad ${app.cfg.animSpeed}%`, modeName(this.mode)); }
  destroy() { this.alive = false; }
  async show() {
    const r = await onDevice(`Mostrar ${modeName(this.mode)}`, () => app.link.command({ cmd: 'SET_MODE', mode: this.mode }), () => { app.cfg.mode = this.mode; restartMirror(); });
    if (r.ok) toast(`${modeName(this.mode)} en tu LilyGO ♥`);
  }
}
