// Reproductor de las animaciones originales en el navegador — misma lógica que animTick() del firmware:
// secuencia original del GIF + fotograma de parpadeo insertado cada blinkMin–blinkMax s tras su anfitrión.
export async function loadAnim(base) {
  const meta = await (await fetch(`${base}/anim.json`)).json();
  const frames = await Promise.all(Array.from({ length: meta.frames }, (_, i) => new Promise((res, rej) => {
    const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = `${base}/f${i}.png`;
  })));
  return { meta, frames };
}

export class AnimPlayer {
  constructor(anim, getCfg) { this.a = anim; this.getCfg = getCfg; this.reset(performance.now()); }
  scaled(ms) { return Math.max(20, Math.floor(ms * 100 / (this.getCfg().animSpeed || 100))); }
  randBlink() { const c = this.getCfg(); return 1000 * c.blinkMin + Math.floor(Math.random() * (1000 * (c.blinkMax - c.blinkMin) + 1)); }
  reset(now) {
    const m = this.a.meta; this.pos = 0; this.inBlink = false; this.afterBlink = false;
    this.frameAt = now; this.frameDur = this.scaled(m.dur[0]); this.nextBlink = now + this.randBlink(); this.show = m.seq[0];
  }
  tick(now) {
    const m = this.a.meta;
    if (now - this.frameAt < this.frameDur) return false;
    this.frameAt = now;
    if (this.inBlink) { this.inBlink = false; this.afterBlink = true; this.show = m.blinkHost; this.frameDur = this.scaled(m.dur[this.pos]); }
    else if (!this.afterBlink && m.seq[this.pos] === m.blinkHost && now >= this.nextBlink) {
      this.inBlink = true; this.nextBlink = now + this.randBlink(); this.show = m.blink; this.frameDur = this.scaled(m.blinkDur);
    } else { this.afterBlink = false; this.pos = (this.pos + 1) % m.seq.length; this.show = m.seq[this.pos]; this.frameDur = this.scaled(m.dur[this.pos]); }
    return true;
  }
  draw(ctx) { ctx.drawImage(this.a.frames[this.show], 0, 0); }
}
