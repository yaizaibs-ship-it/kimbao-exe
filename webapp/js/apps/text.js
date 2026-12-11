// Texto.exe — editor de frases en bucle con previsualización exacta (mismo motor que el firmware)
import { app, store, toast, onDevice, setMirrorPlaylist, setStatusbar, restartMirror } from '../app.js';
import { FB, W, H, FONT_LIST, ICONS } from '../core/kfb.js';
import { TextPlayer, EFFECTS, DEFAULT_ITEM } from '../core/textfx.js';
import { icon } from '../ui/icons.js';

const SWATCHES = ['#ffffff', '#000000', '#e8409c', '#ff8cc6', '#ffc2e2', '#c9a0ff', '#9b6ee8', '#ffd84a', '#8fe3ff', '#3fd36b', '#ff5a5a', '#5a1040'];

export class TextApp {
  constructor(el) {
    this.el = el;
    this.pl = structuredClone(store.get('playlist', null) || app.mirror.playlist || { loop: true, items: [] });
    if (!this.pl.items.length) this.pl.items.push({ ...DEFAULT_ITEM });
    this.sel = 0; this.previewAll = false;
    this.build();
    this.fb = new FB(); this.ctx = el.querySelector('.tprev').getContext('2d'); this.img = this.ctx.createImageData(W, H);
    this.restartPreview();
    const loop = now => { if (!this.alive) return; this.player.render(this.fb, now); this.ctx.putImageData(this.fb.toImageData(this.img), 0, 0); requestAnimationFrame(loop); };
    this.alive = true; requestAnimationFrame(loop);
    this.onConn = () => { if (app.mirror.playlist?.items?.length) { this.pl = structuredClone(app.mirror.playlist); this.sel = 0; this.renderList(); this.fill(); this.restartPreview(); } };
    document.addEventListener('kimbao-connected', this.onConn);
  }
  destroy() { this.alive = false; document.removeEventListener('kimbao-connected', this.onConn); }
  get item() { return this.pl.items[this.sel]; }

  build() {
    this.el.innerHTML = `
      <div class="preview-wrap"><canvas class="tprev" width="320" height="170" aria-label="Previsualización en tiempo real"></canvas></div>
      <div class="row-btns" style="justify-content:center;margin-top:0">
        <button class="xp-btn small pv-one on">Frase seleccionada</button><button class="xp-btn small pv-all">Lista completa</button></div>
      <div class="cols" style="margin-top:8px">
        <fieldset><legend>Frase</legend>
          <textarea class="t-text" maxlength="400" aria-label="Texto"></textarea>
          <div class="icons-bar">${Object.keys(ICONS).map(c => `<button class="xp-btn ins" data-c="${c}" aria-label="Insertar ${c}">${c}</button>`).join('')}</div>
          <label class="row"><span>Color del texto</span><input type="color" class="t-fg"><span class="swatches sw-fg"></span></label>
          <label class="row"><span>Color del fondo</span><input type="color" class="t-bg"><span class="swatches sw-bg"></span></label>
          <label class="row"><span>Tipografía</span><select class="t-font">${FONT_LIST.map(f => `<option value="${f.id}">${f.label}</option>`).join('')}</select></label>
          <label class="row"><span>Tamaño</span><input type="range" min="1" max="6" class="t-size"><b class="v-size"></b></label>
        </fieldset>
        <fieldset><legend>Animación</legend>
          <label class="row"><span>Modo</span><select class="t-fx">${EFFECTS.map(e => `<option value="${e.id}">${e.label}</option>`).join('')}</select></label>
          <label class="row"><span>Velocidad</span><input type="range" min="1" max="10" class="t-speed"><b class="v-speed"></b></label>
          <label class="row"><span>Duración</span><input type="range" min="1" max="30" class="t-dur"><b class="v-dur"></b></label>
          <label class="row"><input type="checkbox" class="t-loop"> <span>Repetir la lista en bucle</span></label>
          <p class="hint">«Alternancia entre frases» hace una transición de persianas al pasar a cada frase.</p>
        </fieldset>
      </div>
      <fieldset><legend>Lista de reproducción</legend>
        <ul class="playlist sunken"></ul>
        <div class="row-btns">
          <button class="xp-btn small" data-a="add">+ Añadir frase</button><button class="xp-btn small" data-a="dup">Duplicar</button>
          <button class="xp-btn small" data-a="up">↑</button><button class="xp-btn small" data-a="down">↓</button>
          <button class="xp-btn small" data-a="del">Borrar</button><button class="xp-btn small" data-a="fav">${icon('star', 1)} Guardar en favoritas</button>
        </div>
      </fieldset>
      <fieldset><legend>Frases favoritas</legend><div class="favs hint"></div></fieldset>
      <div class="progress" hidden><i></i></div>
      <div class="row-btns"><button class="xp-btn primary send">${icon('send', 1.5)} Enviar a mi LilyGO</button></div>`;
    const q = s => this.el.querySelector(s);
    const bind = (sel, key, conv = v => v) => { q(sel).addEventListener('input', e => { this.item[key] = conv(e.target.value); this.changed(); }); };
    bind('.t-text', 'text'); bind('.t-fg', 'fg'); bind('.t-bg', 'bg'); bind('.t-font', 'font');
    bind('.t-size', 'size', Number); bind('.t-fx', 'effect'); bind('.t-speed', 'speed', Number); bind('.t-dur', 'dur', v => Number(v) * 1000);
    q('.t-loop').onchange = e => { this.pl.loop = e.target.checked; this.changed(); };
    this.el.querySelectorAll('.ins').forEach(b => b.onclick = () => {
      const ta = q('.t-text'); const p = ta.selectionStart ?? ta.value.length; ta.value = ta.value.slice(0, p) + b.dataset.c + ta.value.slice(ta.selectionEnd ?? p);
      ta.focus(); ta.selectionStart = ta.selectionEnd = p + b.dataset.c.length; this.item.text = ta.value; this.changed();
    });
    for (const [cls, key] of [['.sw-fg', 'fg'], ['.sw-bg', 'bg']]) {
      for (const c of SWATCHES) { const b = document.createElement('button'); b.style.background = c; b.title = c; b.setAttribute('aria-label', c); b.onclick = e => { e.preventDefault(); this.item[key] = c; this.fill(); this.changed(); }; q(cls).appendChild(b); }
    }
    q('.pv-one').onclick = () => { this.previewAll = false; q('.pv-one').classList.add('on'); q('.pv-all').classList.remove('on'); this.restartPreview(); };
    q('.pv-all').onclick = () => { this.previewAll = true; q('.pv-all').classList.add('on'); q('.pv-one').classList.remove('on'); this.restartPreview(); };
    this.el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => this.action(b.dataset.a));
    q('.send').onclick = () => this.send();
    this.renderList(); this.fill(); this.renderFavs();
  }
  fill() {
    const q = s => this.el.querySelector(s); const it = this.item;
    q('.t-text').value = it.text; q('.t-fg').value = it.fg; q('.t-bg').value = it.bg; q('.t-font').value = it.font;
    q('.t-size').value = it.size; q('.t-fx').value = it.effect; q('.t-speed').value = it.speed; q('.t-dur').value = Math.round(it.dur / 1000);
    q('.t-loop').checked = this.pl.loop !== false; this.labels();
  }
  labels() { const q = s => this.el.querySelector(s); q('.v-size').textContent = '×' + this.item.size; q('.v-speed').textContent = this.item.speed; q('.v-dur').textContent = Math.round(this.item.dur / 1000) + ' s'; }
  changed() { this.labels(); this.renderList(); store.set('playlist', this.pl); this.restartPreview(); }
  restartPreview() { this.player = new TextPlayer(this.previewAll ? this.pl : { loop: true, items: [this.item] }); setStatusbar(this.el, `${this.pl.items.length} frases`, this.pl.loop !== false ? 'Bucle ✓' : 'Sin bucle'); }
  renderList() {
    const ul = this.el.querySelector('.playlist'); ul.innerHTML = '';
    this.pl.items.forEach((it, i) => {
      const li = document.createElement('li'); li.className = i === this.sel ? 'sel' : '';
      li.innerHTML = `<span class="chip" style="background:${it.bg}"><span style="display:block;margin:5px;height:6px;background:${it.fg}"></span></span><span class="txt"></span><span class="meta">${EFFECTS.find(e => e.id === it.effect)?.label || ''}</span>`;
      li.querySelector('.txt').textContent = it.text || '(vacía)';
      li.onclick = () => { this.sel = i; this.renderList(); this.fill(); this.restartPreview(); };
      ul.appendChild(li);
    });
  }
  action(a) {
    const items = this.pl.items;
    if (a === 'add') { items.push({ ...this.item, text: 'Nueva frase ★' }); this.sel = items.length - 1; }
    if (a === 'dup') { items.splice(this.sel + 1, 0, { ...this.item }); this.sel++; }
    if (a === 'up' && this.sel > 0) { [items[this.sel - 1], items[this.sel]] = [items[this.sel], items[this.sel - 1]]; this.sel--; }
    if (a === 'down' && this.sel < items.length - 1) { [items[this.sel + 1], items[this.sel]] = [items[this.sel], items[this.sel + 1]]; this.sel++; }
    if (a === 'del') { if (items.length > 1) { items.splice(this.sel, 1); this.sel = Math.max(0, this.sel - 1); } else toast('La lista necesita al menos una frase'); }
    if (a === 'fav') { const f = store.get('favPhrases', []); f.unshift({ ...this.item }); store.set('favPhrases', f.slice(0, 40)); this.renderFavs(); toast('Frase guardada en favoritas ★'); }
    this.fill(); this.changed();
  }
  renderFavs() {
    const box = this.el.querySelector('.favs'); const favs = store.get('favPhrases', []); box.innerHTML = favs.length ? '' : 'Pulsa «Guardar en favoritas» para tenerlas siempre a mano.';
    favs.forEach((f, i) => {
      const b = document.createElement('button'); b.className = 'xp-btn small'; b.textContent = '★ ' + f.text.slice(0, 24); b.title = 'Añadir a la lista';
      b.onclick = () => { this.pl.items.push({ ...f }); this.sel = this.pl.items.length - 1; this.fill(); this.changed(); };
      const x = document.createElement('button'); x.className = 'xp-btn small'; x.textContent = '×'; x.setAttribute('aria-label', 'Quitar favorita');
      x.onclick = () => { const all = store.get('favPhrases', []); all.splice(i, 1); store.set('favPhrases', all); this.renderFavs(); };
      box.append(b, x);
    });
  }
  async send() {
    const bar = this.el.querySelector('.progress'); const fill = bar.firstElementChild; bar.hidden = false; fill.style.width = '0%';
    const playlist = structuredClone(this.pl);
    const r = await onDevice('Enviar frases', () => app.link.command({ cmd: 'SET_TEXT', playlist, show: true }, p => { fill.style.width = Math.round(p * 100) + '%'; }),
      () => { setMirrorPlaylist(playlist); app.cfg.mode = 'TEXT'; app.cfg.textLoop = playlist.loop; store.set('cfg', app.cfg); restartMirror(); });
    if (r.ok) toast('Frases en tu LilyGO ♥ (siguen aunque cierres la app)');
    bar.hidden = true;
  }
}
