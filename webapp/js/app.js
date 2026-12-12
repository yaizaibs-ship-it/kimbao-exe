// KIMBAO.exe — aplicación principal (escritorio XP rosa, ventanas y espejo de la LilyGO)
import { PROTO } from './protocol_gen.js';
import { KimbaoLink, detectBluetooth, STATUS_TEXT } from './ble.js';
import { FB, W, H } from './core/kfb.js';
import { TextPlayer } from './core/textfx.js';
import { decodeKIMG } from './core/krle.js';
import { loadAnim, AnimPlayer } from './core/anim.js';
import { icon } from './ui/icons.js';
import { WardrobeApp } from './apps/wardrobe.js';
import { TextApp } from './apps/text.js';
import { AnimApp } from './apps/animapp.js';
import { SettingsApp } from './apps/settings.js';
import { BluetoothApp } from './apps/bluetooth.js';
import { ConverterApp } from './apps/converter.js';

// ---------------- almacenamiento local ----------------
export const store = {
  get(k, d) { try { const v = localStorage.getItem('kimbao.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('kimbao.' + k, JSON.stringify(v)); } catch { toast('No se pudo guardar en este navegador'); } },
};

export const DEFAULT_CFG = { mode: 'WARDROBE', idleMode: 'KEEP', brightness: 200, animSpeed: 100, blinkMin: 5, blinkMax: 8, autoInterval: 30, autoModes: ['WARDROBE', 'SEWING', 'COMPUTER'], rotation: 1, textLoop: true, outfit: {} };

// ---------------- estado global ----------------
export const app = {
  link: new KimbaoLink(),
  demo: store.get('demo', false),
  cfg: { ...DEFAULT_CFG, ...store.get('cfg', {}) },     // última configuración conocida de la placa
  mirror: { source: 'none', wardrobePx: null, playlist: store.get('playlist', { loop: true, items: [] }), autoIdx: 0, autoAt: 0, showing: null },
  anims: {}, logLines: [], bt: null,
};
app.link.autoReconnect = store.get('autoReconnect', true);
app.link.fastWrites = store.get('fastWrites2', true);
export const WEBAPP_VERSION = '1.4';

export function toast(msg, ms = 2600) {
  const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms);
}
export function log(text, kind = 'info') {
  app.logLines.push({ text, kind, t: new Date() }); if (app.logLines.length > 300) app.logLines.shift();
  document.dispatchEvent(new CustomEvent('kimbao-log'));
}
app.link.addEventListener('log', e => log(e.detail.text, e.detail.kind));

// Ejecuta una acción en la placa. En demo no se envía nada: se avisa y solo cambia la vista previa local.
export async function onDevice(label, fn, applyLocal) {
  if (app.demo && app.link.state !== 'connected') {
    log(`DEMO · ${label}: no enviado (no hay placa)`, 'warn'); toast(`Modo demo: «${label}» solo en la vista previa`);
    applyLocal?.(); renderMirrorLabel(); return { demo: true };
  }
  if (app.link.state !== 'connected') { toast('Conecta tu LilyGO primero (botón Conectar)'); return { offline: true }; }
  try {
    const r = await fn();
    if (r && r.status !== PROTO.status.OK) { toast(`La placa respondió: ${STATUS_TEXT[r.status]}`); return { error: r }; }
    applyLocal?.(); if (r?.json?.config) syncFromStatus(r.json); renderMirrorLabel();
    return { ok: true, r };
  } catch (e) { toast(e.message); log(`${label}: ${e.message}`, 'err'); return { error: e }; }
}

export function syncFromStatus(st) {
  if (!st?.config) return;
  app.cfg = { ...app.cfg, ...st.config }; store.set('cfg', app.cfg); app.mirror.source = 'device';
  document.dispatchEvent(new CustomEvent('kimbao-status', { detail: st }));
}

// ---------------- espejo de la pantalla de la LilyGO ----------------
const mirrorCanvas = document.getElementById('mirror'); const mctx = mirrorCanvas.getContext('2d');
const mfb = new FB(); const mimg = mctx.createImageData(W, H);
let textPlayer = new TextPlayer(app.mirror.playlist); let animPlayers = {}; let lastShown = null;
export function setMirrorPlaylist(pl) { app.mirror.playlist = pl; textPlayer = new TextPlayer(pl); }
export function setMirrorWardrobe(px) { app.mirror.wardrobePx = px; lastShown = null; }
export function restartMirror() { app.mirror.autoAt = performance.now(); app.mirror.autoIdx = 0; lastShown = null; }

function currentShowing(now) {
  const c = app.cfg;
  if (c.mode !== 'AUTO') return c.mode;
  const list = (c.autoModes && c.autoModes.length) ? c.autoModes : ['WARDROBE'];
  if (now - app.mirror.autoAt >= c.autoInterval * 1000) { app.mirror.autoAt = now; app.mirror.autoIdx = (app.mirror.autoIdx + 1) % list.length; }
  return list[app.mirror.autoIdx % list.length];
}
function mirrorFrame(now) {
  const showing = currentShowing(now);
  if (showing !== lastShown) {
    if (showing === 'TEXT') textPlayer = new TextPlayer(app.mirror.playlist);
    if (animPlayers[showing]) animPlayers[showing].reset(now);
  }
  if (showing === 'WARDROBE') {
    if (lastShown !== 'WARDROBE') { if (app.mirror.wardrobePx) { mfb.px.set(app.mirror.wardrobePx); mctx.putImageData(mfb.toImageData(mimg), 0, 0); } }
  } else if (showing === 'TEXT') { textPlayer.render(mfb, now); mctx.putImageData(mfb.toImageData(mimg), 0, 0); }
  else { const p = animPlayers[showing]; if (p && (p.tick(now) || lastShown !== showing)) p.draw(mctx); }
  if (showing !== lastShown) { lastShown = showing; app.mirror.showing = showing; renderMirrorLabel(); }
  requestAnimationFrame(mirrorFrame);
}
const MODE_ES = { WARDROBE: 'Armario', TEXT: 'Frases', SEWING: 'Costura', COMPUTER: 'Ordenador', AUTO: 'Automático' };
export function modeName(m) { return MODE_ES[m] || m; }
function renderMirrorLabel() {
  const el = document.getElementById('mirror-label');
  const src = app.link.state === 'connected' ? 'en la placa' : app.demo ? 'vista previa demo' : 'último estado conocido';
  el.textContent = `${modeName(app.cfg.mode)}${app.cfg.mode === 'AUTO' ? ' → ' + modeName(app.mirror.showing) : ''} · ${src}`;
}

// ---------------- estado Bluetooth en el dock ----------------
function renderBT() {
  const s = app.link.state; const pill = document.getElementById('bt-pill'); const txt = document.getElementById('bt-text');
  const btn = document.getElementById('dock-connect'); const tray = document.getElementById('tray-bt');
  pill.className = 'pill ' + (s === 'connected' ? 'on' : (s === 'disconnected' ? (app.demo ? 'demo' : 'off') : 'busy'));
  const st = app.link.status;
  txt.textContent = s === 'connected' ? `Conectada · ${st?.battery_mV ? (st.battery_mV / 1000).toFixed(2) + ' V' : ''}` :
    s === 'connecting' ? 'Conectando…' : s === 'handshake' ? 'Verificando protocolo…' : s === 'reconnecting' ? 'Reconectando…' : app.demo ? 'Modo demo (sin placa)' : 'Sin conectar';
  btn.textContent = s === 'connected' ? 'Desconectar' : 'Conectar';
  tray.textContent = s === 'connected' ? '● BT' : '✕ BT';
  renderMirrorLabel();
}
app.link.addEventListener('state', async e => {
  renderBT();
  if (e.detail.state === 'connected') {
    syncFromStatus(e.detail.status);
    toast('♥ LilyGO conectada');
    try { const t = await app.link.command({ cmd: 'GET_TEXT' }); if (t.json) { setMirrorPlaylist(t.json); } } catch { }
    const res = e.detail.status?.resources;
    if (res && Object.values(res).some(v => !v)) { const { installResources } = await import('./resources.js'); await installResources(); }
    document.dispatchEvent(new CustomEvent('kimbao-connected'));
  }
});
app.link.addEventListener('transfer', e => {
  const { name, p } = e.detail; const txt = document.getElementById('bt-text'); const pill = document.getElementById('bt-pill');
  if (p === null) { renderBT(); return; }
  pill.className = 'pill busy'; txt.textContent = `Enviando ${name.replace(/\.(kimg|z)$/, '')} ${Math.round(p * 100)}%`;
});
app.link.addEventListener('device-event', e => { syncFromStatus(e.detail); renderBT(); log('La placa cambió de estado (botón físico)', 'info'); });

export async function connectFlow() {
  if (app.link.state === 'connected') { app.link.disconnect(); return; }
  try { await app.link.connect(); }
  catch (e) { if (e.name !== 'NotFoundError') { toast(e.message); log(`Conexión: ${e.message}`, 'err'); } else log('Búsqueda cancelada', 'warn'); renderBT(); }
}
document.getElementById('dock-connect').onclick = connectFlow;
document.getElementById('dock-bt').onclick = () => openWindow('bluetooth');

// ---------------- gestor de ventanas ----------------
import {camera} from './camera.js';
const APPS = {
  camara:{title:'Cámara.exe',icon:'cam',w:410,make:el=>camera(el,app.link,()=>app.demo)},
  armario: { title: 'Armario.exe', icon: 'hanger', w: 720, make: el => new WardrobeApp(el) },
  texto: { title: 'Texto.exe', icon: 'text', w: 700, make: el => new TextApp(el) },
  cosiendo: { title: 'Cosiendo.exe', icon: 'sewing', w: 380, make: el => new AnimApp(el, 'SEWING') },
  creative: { title: 'Creative.exe', icon: 'computer', w: 380, make: el => new AnimApp(el, 'COMPUTER') },
  ajustes: { title: 'Ajustes.exe', icon: 'gear', w: 520, make: el => new SettingsApp(el) },
  bluetooth: { title: 'Bluetooth', icon: 'bluetooth', w: 520, make: el => new BluetoothApp(el) },
  conversor: { title: 'Conversor.exe', icon: 'disk', w: 560, make: el => new ConverterApp(el) },
};
const wins = {}; let zTop = 10; let cascade = 0;
export function openWindow(id) {
  const def = APPS[id]; if (!def) return;
  if (wins[id]) { wins[id].el.classList.remove('min'); focus(id); return; }
  const el = document.createElement('section'); el.className = 'win'; el.setAttribute('aria-label', def.title);
  el.innerHTML = `<div class="titlebar">${icon(def.icon, 1.4)}<span class="ttl">${def.title}</span>
    <button class="tb-btn mn" aria-label="Minimizar">_</button><button class="tb-btn mx" aria-label="Maximizar">□</button><button class="tb-btn x" aria-label="Cerrar">×</button></div>
    <div class="menubar"><span>Archivo</span><span>Edición</span><span>Ver</span><span>Ayuda</span></div><div class="win-body"></div>
    <div class="statusbar"><span class="sb-left">Listo</span><span class="sb-right">♥</span></div>`;
  const desk = document.getElementById('desktop');
  const w = Math.min(def.w, desk.clientWidth - 20);
  el.style.width = w + 'px'; el.style.left = Math.max(8, Math.min(desk.clientWidth - w - 8, 120 + cascade * 28)) + 'px'; el.style.top = '6px';
  cascade = (cascade + 1) % 6;
  document.getElementById('windows').appendChild(el);
  const inst = def.make(el.querySelector('.win-body'), el);
  wins[id] = { el, inst };
  const pane=el.querySelector('.win-body');
  if(id==='texto'){
    const cols=pane.querySelector('.cols');
    cols.before(...cols.children);cols.remove();
    const first=pane.querySelector('fieldset');
    const colors=document.createElement('fieldset');
    colors.innerHTML='<legend>Colores</legend>';
    colors.append(...Array.from(first.querySelectorAll('label')).filter(l=>l.querySelector('input[type=color]')));
    first.after(colors);
    groupControls(pane,[['Texto',':scope > fieldset:nth-of-type(1)'],['Color',':scope > fieldset:nth-of-type(2)'],['Animación',':scope > fieldset:nth-of-type(3)'],['Lista',':scope > fieldset:nth-of-type(n+4)']]);
  }
  if(id==='ajustes'||id==='bluetooth'){
    const titles=id==='ajustes'?['Pantalla','Animación','Reposo','Bluetooth']:['LilyGO','Navegador','Registro','Demo'];
    groupControls(pane,titles.map((title,i)=>[title,':scope > fieldset:nth-of-type('+(i+1)+')']));
  }
  if(id==='conversor')groupControls(pane,[['Imagen',':scope > label,:scope > p'],['Exportar',':scope > .row-btns']]);

  el.querySelector('.mn').onclick = () => { el.classList.add('min'); if(id==='camara') inst.close(); renderTasks(); };
  el.querySelector('.mx').onclick = () => el.classList.toggle('max');
  el.querySelector('.x').onclick = () => closeWindow(id);
  el.addEventListener('pointerdown', () => focus(id));
  drag(el, el.querySelector('.titlebar'));
  focus(id); renderTasks(); document.body.classList.add('has-window');
  if (matchMedia('(max-width: 760px)').matches) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
export function setStatusbar(bodyEl, left, right) {
  const win = bodyEl.closest('.win'); if (!win) return;
  if (left !== undefined) win.querySelector('.sb-left').textContent = left;
  if (right !== undefined) win.querySelector('.sb-right').textContent = right;
}
function closeWindow(id) {
  const w = wins[id]; if (!w) return; w.inst?.destroy?.(); w.el.remove(); delete wins[id]; renderTasks();
  if (!Object.keys(wins).length) document.body.classList.remove('has-window');
}
function focus(id) {
  if(id!=='camara') wins.camara?.inst.close();
  if(innerWidth<=760) for(const k in wins)wins[k].el.classList.toggle('min',k!==id);
  document.body.classList.add('has-window');
  for (const k in wins) wins[k].el.classList.toggle('focused', k === id);
  wins[id].el.style.zIndex = ++zTop; renderTasks(id);
}
function renderTasks(active) {
  const t = document.getElementById('tasks'); t.innerHTML = '';
  for (const id in wins) {
    const b = document.createElement('button'); b.className = 'task' + (id === active ? ' active' : ''); b.textContent = APPS[id].title;
    b.onclick = () => { wins[id].el.classList.remove('min'); focus(id); wins[id].el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    t.appendChild(b);
  }
}
function drag(win, handle) {
  let sx, sy, ox, oy, on = false;
  handle.addEventListener('pointerdown', e => {
    if (e.target.closest('button') || matchMedia('(max-width: 760px)').matches || win.classList.contains('max')) return;
    on = true; sx = e.clientX; sy = e.clientY; ox = win.offsetLeft; oy = win.offsetTop; handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener('pointermove', e => { if (!on) return; win.style.left = Math.max(-100, ox + e.clientX - sx) + 'px'; win.style.top = Math.max(0, oy + e.clientY - sy) + 'px'; });
  handle.addEventListener('pointerup', () => { on = false; });
}

// ---------------- escritorio ----------------
const DESK = [['armario', 'Armario.exe', 'hanger'], ['texto', 'Texto.exe', 'text'], ['cosiendo', 'Cosiendo.exe', 'sewing'], ['creative', 'Creative.exe', 'computer'], ['camara','Cámara.exe','cam'], ['ajustes', 'Ajustes.exe', 'gear'], ['bluetooth', 'Bluetooth', 'bluetooth'], ['conversor', 'Conversor.exe', 'disk']];
const iconsEl = document.getElementById('icons');
for (const [id, label, ic] of DESK) {
  const b = document.createElement('button'); b.className = 'desk-icon';
  b.innerHTML = `${icon(ic, 3)}<span>${label}</span>`; b.onclick = () => openWindow(id);
  iconsEl.appendChild(b);
}
document.getElementById('start').onclick = () => { wins.camara?.inst.close();document.body.classList.remove('has-window'); for (const id in wins) wins[id].el.classList.add('min'); renderTasks(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
setInterval(() => { document.getElementById('clock').textContent = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }); }, 1000);

// ---------------- arranque ----------------
(async function boot() {
  renderBT();
  try {
    const [sew, comp] = await Promise.all([loadAnim('anim/sewing'), loadAnim('anim/computer')]);
    app.anims.SEWING = sew; app.anims.COMPUTER = comp;
    animPlayers.SEWING = new AnimPlayer(sew, () => app.cfg); animPlayers.COMPUTER = new AnimPlayer(comp, () => app.cfg);
  } catch (e) { log('No se pudieron cargar las animaciones: ' + e.message, 'err'); }
  // vista previa inicial del armario con el último look conocido
  try { const { composeWardrobePx } = await import('./apps/wardrobe.js'); setMirrorWardrobe(await composeWardrobePx(app.cfg.outfit && Object.keys(app.cfg.outfit).length ? app.cfg.outfit : null)); } catch (e) { log('Armario: ' + e.message, 'err'); }
  restartMirror(); requestAnimationFrame(mirrorFrame);
  app.bt = await detectBluetooth();
  log(app.bt.source ? `Bluetooth disponible: ${app.bt.source}` : `Sin Web Bluetooth en este navegador${app.bt.ios ? ' (iPhone: activa la extensión beacio en Safari)' : ''}`, app.bt.source ? 'ok' : 'warn');
  if (!app.bt.secure) log('La página no es HTTPS: Web Bluetooth no funcionará. Ábrela desde GitHub Pages.', 'err');
  // reconexión silenciosa si el navegador recuerda la placa (Chrome/Android)
  if (app.link.autoReconnect && navigator.bluetooth?.getDevices) { try { await app.link.reconnect(); } catch { } }
  openWindow(matchMedia('(max-width: 760px)').matches ? 'armario' : 'armario');
})();
export function groupControls(body, groups){
  const nav=document.createElement('div'); nav.className='compactNav';
  const panes=groups.map(([name,selector])=>[name,[...body.querySelectorAll(selector)]]);
  panes[0][1][0].before(nav);
  for(const [name,nodes] of panes){
    const btn=document.createElement('button');btn.className='xp-btn small';btn.textContent=name;
    btn.onclick=()=>{
      for(const [,rows] of panes) for(const row of rows)row.hidden=!nodes.includes(row);
      for(const b of nav.children)b.classList.toggle('on',b===btn);
      body.scrollTop=0;
    };nav.append(btn);
  }
  nav.firstChild.click();
}
