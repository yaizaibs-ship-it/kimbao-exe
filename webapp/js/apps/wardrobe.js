import {groupControls} from '../app.js';
// Armario.exe — juego de vestir por capas. El catálogo sale de catalog/manifest.json:
// añadir prendas = añadir PNG + entrada JSON (o importarlas aquí mismo con «Añadir prenda»).
import { app, store, toast, onDevice, setMirrorWardrobe, setStatusbar, restartMirror } from '../app.js';
import { FB } from '../core/kfb.js';
import { renderWardrobe, outfitLayers } from '../core/scene.js';
import { encodeKIMG } from '../core/krle.js';
import { icon } from '../ui/icons.js';

let catalogPromise = null;
// Carga manifest + sprites (y prendas propias guardadas en este navegador)
export function loadCatalog() {
  if (catalogPromise) return catalogPromise;
  catalogPromise = (async () => {
    const manifest = await (await fetch('catalog/manifest.json', { cache: 'no-cache' })).json();
    const custom = store.get('customItems', []);
    for (const c of custom) if (!manifest.items.some(i => i.id === c.id)) manifest.items.push({ ...c, custom: true });
    const files = [manifest.base, ...manifest.items.map(i => i.file)];
    const sprites = {};
    await Promise.all(files.map(f => new Promise((res) => {
      const custom = manifest.items.find(i => i.file === f && i.custom);
      const im = new Image(); im.onload = () => {
        const c = document.createElement('canvas'); c.width = manifest.canvas.width; c.height = manifest.canvas.height;
        const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0);
        sprites[f] = { img: c, rgba: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }; res();
      };
      im.onerror = () => { console.warn('Falta sprite', f); res(); };
      im.src = custom ? custom.dataUrl : 'catalog/' + f;
    })));
    manifest.items = manifest.items.filter(i => sprites[i.file]);
    return { manifest, sprites };
  })();
  return catalogPromise;
}
function resetCatalog() { catalogPromise = null; }

export function normalizeOutfit(manifest, outfit) {
  const o = {}; for (const cat of manifest.layer_order.slice(1)) o[cat] = null;
  for (const [cat, id] of Object.entries(outfit || {})) if (manifest.items.some(i => i.id === id && i.category === cat)) o[cat] = id;
  // un vestido «cubre» la parte de abajo
  for (const cat in o) { const it = manifest.items.find(i => i.id === o[cat]); if (it?.covers) for (const c of it.covers) o[c] = null; }
  return o;
}
export async function composeWardrobePx(outfit) {
  const { manifest, sprites } = await loadCatalog();
  const o = normalizeOutfit(manifest, outfit || manifest.default_outfit);
  const layers = outfitLayers(manifest, o);
  const fb = new FB();
  renderWardrobe(fb, manifest, layers.map(l => sprites[l.key]).filter(Boolean), layers.filter(l => l.item).map(l => l.item.label));
  return fb.px;
}

function bbox(rgba, w, h) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rgba[(y * w + x) * 4 + 3] >= 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? [0, 0, w, h] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}

export class WardrobeApp {
  constructor(el) {
    this.el = el; this.group = 'tops'; this.live = store.get('liveSync', true); this.sending = false; this.queued = false;
    el.innerHTML = '<p class="hint">Cargando armario…</p>';
    loadCatalog().then(c => { this.c = c; this.outfit = normalizeOutfit(c.manifest, app.cfg.outfit && Object.keys(app.cfg.outfit).length ? app.cfg.outfit : c.manifest.default_outfit); this.build(); })
      .catch(e => { el.innerHTML = `<p class="hint">No se pudo cargar el catálogo: ${e.message}</p>`; });
    this.onConn = () => { if (this.c && app.cfg.outfit && Object.keys(app.cfg.outfit).length) { this.outfit = normalizeOutfit(this.c.manifest, app.cfg.outfit); this.drawDoll(); this.renderCatalog(); } };
    document.addEventListener('kimbao-connected', this.onConn);
  }
  destroy() { document.removeEventListener('kimbao-connected', this.onConn); }

  build() {
    const m = this.c.manifest;
    this.el.innerHTML = `
      <div class="wardrobe">
        <div><div class="doll-stage"><canvas width="96" height="144" class="doll"></canvas></div>
          <div class="hint" style="text-align:center">Mi armario ♡</div></div>
        <div class="cats" role="tablist">${m.groups.map(g => `<button class="xp-btn cat-btn" data-g="${g.id}" title="${g.label}" aria-label="${g.label}">${icon(g.icon, 2)}</button>`).join('')}</div>
        <div><div class="hint grp-label"></div><div class="catalog sunken" role="listbox"></div></div>
      </div>
      <div class="row-btns">
        <button class="xp-btn" data-a="random">${icon('dice', 1.5)} Outfit aleatorio</button>
        <button class="xp-btn" data-a="reset">${icon('undo', 1.5)} Restablecer</button>
        <button class="xp-btn" data-a="save">${icon('disk', 1.5)} Guardar outfit</button>
        <button class="xp-btn" data-a="fav">${icon('heart', 1.5)} Look favorito</button>
        <button class="xp-btn primary" data-a="apply">${icon('send', 1.5)} Aplicar look</button>
      </div>
      <label class="row"><input type="checkbox" class="live" ${this.live ? 'checked' : ''}> <span>Actualizar la LilyGO en cada cambio</span></label>
      <div class="progress" hidden><i></i></div>
      <fieldset style="margin-top:10px"><legend>Mis looks</legend>
        <label class="row"><input type="checkbox" class="only-fav"> <span>Solo favoritos ♥</span></label>
        <div class="looks"></div></fieldset>
      <details><summary><b>Añadir nuevas prendas</b></summary>
        <p class="hint">PNG con fondo transparente de ${m.canvas.width}×${m.canvas.height} px, dibujado sobre la misma pose (usa <a href="catalog/${m.base}" download>la muñeca base</a> como plantilla). Se guarda en este navegador. Para añadirla para siempre, cópiala en <code>catalog/</code> y regístrala en <code>manifest.json</code>.</p>
        <label class="row"><span>Archivo PNG</span><input type="file" accept="image/png" class="add-file"></label>
        <label class="row"><span>Nombre</span><input type="text" class="add-name" maxlength="28" placeholder="Vestido lila"></label>
        <label class="row"><span>Tipo</span><select class="add-group">${m.groups.map(g => `<option value="${g.id}">${g.label}</option>`).join('')}</select></label>
        <div class="row-btns"><button class="xp-btn add-btn">Añadir prenda</button></div>
        <div class="custom-list hint"></div>
      </details>`;
    this.doll = this.el.querySelector('.doll').getContext('2d'); this.doll.imageSmoothingEnabled = false;
    this.el.querySelectorAll('.cat-btn').forEach(b => b.onclick = () => { this.group = b.dataset.g; this.renderCatalog(); });
    this.el.querySelector('.live').onchange = e => { this.live = e.target.checked; store.set('liveSync', this.live); };
    this.el.querySelector('.only-fav').onchange = () => this.renderLooks();
    this.el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => this.action(b.dataset.a));
    this.el.querySelector('.add-btn').onclick = () => this.addCustom();
    this.renderCatalog(); this.drawDoll(); this.renderLooks(); this.renderCustom();
    groupControls(this.el,[['Vestir',':scope > .wardrobe,:scope > label,:scope > .row-btns'],['Mis looks',':scope > fieldset,:scope > details']]);
  }

  drawDoll() {
    const { manifest, sprites } = this.c; const ctx = this.doll; ctx.clearRect(0, 0, 96, 144);
    for (const L of outfitLayers(manifest, this.outfit)) if (sprites[L.key]) ctx.drawImage(sprites[L.key].img, 0, 0);
    const n = Object.values(this.outfit).filter(Boolean).length;
    setStatusbar(this.el, `${n} prendas puestas`, app.link.state === 'connected' ? 'LilyGO conectada ♥' : app.demo ? 'Demo' : 'Sin placa');
  }
  thumb(item) {
    const s = this.c.sprites[item.file]; const [x, y, w, h] = bbox(s.rgba, s.w, s.h);
    const c = document.createElement('canvas'); c.width = 60; c.height = 60; const k = Math.max(1, Math.floor(Math.min(60 / w, 60 / h)));
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const dw = Math.min(60, w * k), dh = Math.min(60, h * k); g.drawImage(s.img, x, y, w, h, Math.floor((60 - dw) / 2), Math.floor((60 - dh) / 2), dw, dh);
    return c;
  }
  renderCatalog() {
    const m = this.c.manifest; const cat = this.el.querySelector('.catalog'); cat.innerHTML = '';
    const g = m.groups.find(x => x.id === this.group); this.el.querySelector('.grp-label').textContent = g ? g.label : '';
    this.el.querySelectorAll('.cat-btn').forEach(b => b.classList.toggle('on', b.dataset.g === this.group));
    const items = m.items.filter(i => (i.group || i.category) === this.group);
    if (!items.length) { cat.innerHTML = `<p class="hint">Aún no hay ${g?.label.toLowerCase()}. Añádelos con «Añadir nuevas prendas» ↓</p>`; return; }
    for (const it of items) {
      const b = document.createElement('button'); b.className = 'item' + (this.outfit[it.category] === it.id ? ' sel' : '');
      b.setAttribute('role', 'option'); b.setAttribute('aria-selected', this.outfit[it.category] === it.id);
      b.appendChild(this.thumb(it)); const l = document.createElement('span'); l.textContent = it.label + (it.custom ? ' ✦' : ''); b.appendChild(l);
      b.onclick = () => { this.toggle(it); };
      cat.appendChild(b);
    }
  }
  toggle(it) {
    const m = this.c.manifest;
    if (this.outfit[it.category] === it.id) this.outfit[it.category] = null;   // quitar prenda
    else {
      this.outfit[it.category] = it.id;
      if (it.covers) for (const c of it.covers) this.outfit[c] = null;
      // si ponemos algo debajo de un vestido, el vestido se quita
      for (const cat in this.outfit) { const o = m.items.find(i => i.id === this.outfit[cat]); if (o?.covers?.includes(it.category)) this.outfit[cat] = null; }
    }
    this.changed();
  }
  changed() { this.drawDoll(); this.renderCatalog(); if (this.live) this.scheduleSend(); }
  scheduleSend() { clearTimeout(this._t); this._t = setTimeout(() => this.send(false), 650); }

  async send(explicit) {
    if (this.sending) { this.queued = true; return; }
    if (!explicit && app.link.state !== 'connected') {          // sin placa: en demo solo cambia la vista previa
      if (app.demo) { setMirrorWardrobe(await composeWardrobePx(this.outfit)); if (app.cfg.mode !== 'WARDROBE') { app.cfg.mode = 'WARDROBE'; restartMirror(); } }
      return;
    }
    this.sending = true; const bar = this.el.querySelector('.progress'); const fill = bar.firstElementChild;
    const px = await composeWardrobePx(this.outfit); const kimg = encodeKIMG(px, 320, 170);
    const outfit = { ...this.outfit };
    bar.hidden = false; fill.style.width = '0%';
    const res = await onDevice('Aplicar look', async () => {
      const up = await app.link.upload('wardrobe.kimg', kimg, p => { fill.style.width = Math.round(p * 100) + '%'; });
      if (up.status !== 0) return up;
      return app.link.command({ cmd: 'SET_OUTFIT', outfit, show: true });
    }, () => { setMirrorWardrobe(px); app.cfg.outfit = outfit; app.cfg.mode = 'WARDROBE'; store.set('cfg', app.cfg); restartMirror(); });
    if (res.ok) toast('Look aplicado en tu LilyGO ♥');
    bar.hidden = true; this.sending = false;
    if (this.queued) { this.queued = false; this.send(false); }
  }

  action(a) {
    const m = this.c.manifest;
    if (a === 'random') {
      const o = {};
      for (const cat of m.layer_order.slice(1)) {
        const opts = m.items.filter(i => i.category === cat);
        const optional = cat === 'outerwear' || cat === 'accessories';
        o[cat] = opts.length && (!optional || Math.random() < 0.45) ? opts[Math.floor(Math.random() * opts.length)].id : null;
      }
      this.outfit = normalizeOutfit(m, o); this.changed();
    }
    if (a === 'reset') { this.outfit = normalizeOutfit(m, m.default_outfit); this.changed(); }
    if (a === 'save' || a === 'fav') {
      const looks = store.get('looks', []);
      const name = a === 'fav' ? `Favorito ${looks.filter(l => l.fav).length + 1}` : (prompt('Nombre del outfit', `Look ${looks.length + 1}`) || '').trim();
      if (!name) return;
      looks.unshift({ id: Date.now(), name, outfit: { ...this.outfit }, fav: a === 'fav' }); store.set('looks', looks.slice(0, 60));
      toast(a === 'fav' ? 'Añadido a favoritos ♥' : 'Outfit guardado'); this.renderLooks();
    }
    if (a === 'apply') this.send(true);
  }
  renderLooks() {
    const wrap = this.el.querySelector('.looks'); wrap.innerHTML = '';
    const onlyFav = this.el.querySelector('.only-fav').checked;
    const looks = store.get('looks', []).filter(l => !onlyFav || l.fav);
    if (!looks.length) { wrap.innerHTML = '<p class="hint">Guarda tus outfits para tenerlos a mano.</p>'; return; }
    for (const l of looks) {
      const d = document.createElement('div'); d.className = 'look';
      const c = document.createElement('canvas'); c.width = 96; c.height = 144; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      for (const L of outfitLayers(this.c.manifest, normalizeOutfit(this.c.manifest, l.outfit))) if (this.c.sprites[L.key]) g.drawImage(this.c.sprites[L.key].img, 0, 0);
      c.title = 'Ponerme este look'; c.onclick = () => { this.outfit = normalizeOutfit(this.c.manifest, l.outfit); this.changed(); };
      const fav = document.createElement('button'); fav.className = 'fav' + (l.fav ? ' on' : ''); fav.textContent = '♥'; fav.setAttribute('aria-label', 'Favorito');
      fav.onclick = () => { const all = store.get('looks', []); const x = all.find(z => z.id === l.id); if (x) x.fav = !x.fav; store.set('looks', all); this.renderLooks(); };
      const del = document.createElement('button'); del.className = 'del'; del.textContent = '×'; del.setAttribute('aria-label', 'Borrar');
      del.onclick = () => { store.set('looks', store.get('looks', []).filter(z => z.id !== l.id)); this.renderLooks(); };
      const name = document.createElement('div'); name.textContent = l.name;
      d.append(fav, del, c, name); wrap.appendChild(d);
    }
  }
  addCustom() {
    const m = this.c.manifest; const f = this.el.querySelector('.add-file').files[0];
    const label = this.el.querySelector('.add-name').value.trim(); const group = this.el.querySelector('.add-group').value;
    if (!f || !label) { toast('Elige un PNG y ponle nombre'); return; }
    const catOf = { tops: 'tops', pantalones: 'bottoms', faldas: 'bottoms', vestidos: 'tops', chaquetas: 'outerwear', zapatos: 'shoes', accesorios: 'accessories' };
    const rd = new FileReader();
    rd.onload = () => {
      const im = new Image(); im.onload = () => {
        if (im.width !== m.canvas.width || im.height !== m.canvas.height) { toast(`El PNG debe medir ${m.canvas.width}×${m.canvas.height} px (mide ${im.width}×${im.height})`); return; }
        const id = 'custom_' + Date.now().toString(36);
        const item = { id, category: catOf[group], group, label, file: `custom/${id}.png`, dataUrl: rd.result, ...(group === 'vestidos' ? { covers: ['bottoms'] } : {}) };
        store.set('customItems', [...store.get('customItems', []), item]);
        resetCatalog(); loadCatalog().then(c => { this.c = c; this.group = group; this.build(); toast('Prenda añadida ✦'); });
      }; im.src = rd.result;
    };
    rd.readAsDataURL(f);
  }
  renderCustom() {
    const list = this.el.querySelector('.custom-list'); const items = store.get('customItems', []);
    list.innerHTML = items.length ? 'Prendas propias: ' : '';
    for (const it of items) {
      const b = document.createElement('button'); b.className = 'xp-btn small'; b.textContent = `× ${it.label}`;
      b.onclick = () => { store.set('customItems', store.get('customItems', []).filter(x => x.id !== it.id)); resetCatalog(); loadCatalog().then(c => { this.c = c; this.outfit = normalizeOutfit(c.manifest, this.outfit); this.build(); }); };
      list.appendChild(b);
    }
  }
}
