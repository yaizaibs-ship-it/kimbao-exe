// KIMBAO.exe ligera: armario sencillo, costura, ordenador, texto y foto.
// Usa el mismo transporte BLE, códec KIMG y motor de texto que la versión completa.
import { PROTO } from './protocol_gen.js';
import { KimbaoLink, STATUS_TEXT, detectBluetooth } from './ble.js';
import { FB, W, H } from './core/kfb.js';
import { encodeKIMG } from './core/krle.js';
import { renderWardrobe, outfitLayers } from './core/scene.js';
import { TextPlayer } from './core/textfx.js';

const VERSION = '2.1 ligera';
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem('kimbao.lite.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('kimbao.lite.' + k, JSON.stringify(v)); } catch { } },
};
const link = new KimbaoLink();
link.fastWrites = false;          // escritura con confirmación: la que funciona bien en iPhone + beacio
link.autoReconnect = true;
$('ver').textContent = VERSION;

// ---------- avisos y registro ----------
function toast(msg, ms = 2800) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), ms); }
const lines = [];
function log(text, kind = 'info') {
  lines.push({ t: new Date(), text, kind }); if (lines.length > 200) lines.shift();
  $('log').innerHTML = lines.slice(-60).map(l => `<div class="${l.kind}">[${l.t.toLocaleTimeString('es-ES')}] ${l.text.replace(/</g, '&lt;')}</div>`).join('');
}
link.addEventListener('log', e => log(e.detail.text, e.detail.kind));
$('copylog').onclick = async () => {
  const t = `KIMBAO.exe web ${VERSION} · ${navigator.userAgent}\n` + lines.map(l => `[${l.t.toLocaleTimeString('es-ES')}] ${l.text}`).join('\n');
  try { await navigator.clipboard.writeText(t); toast('Registro copiado'); } catch { toast('No se pudo copiar: haz una captura'); }
};

// ---------- estado de conexión ----------
function renderStatus() {
  const s = link.state; const pill = $('status');
  pill.className = 'pill ' + (s === 'connected' ? 'on' : s === 'disconnected' ? 'off' : 'busy');
  const mv = link.status?.battery_mV;
  $('status-text').textContent = s === 'connected' ? `Conectada${mv ? ' · ' + (mv / 1000).toFixed(2) + ' V' : ''}` :
    s === 'disconnected' ? 'Sin conectar' : s === 'reconnecting' ? 'Reconectando…' : 'Conectando…';
  $('connect').textContent = s === 'connected' ? 'Desconectar' : 'Conectar';
}
link.addEventListener('state', async e => {
  renderStatus();
  if (e.detail.state === 'connected') {
    toast('♥ LilyGO conectada');
    if (link.status?.config?.brightness) $('bright').value = link.status.config.brightness;
    if (link.status?.config?.colorMode !== undefined) $('color').value = link.status.config.colorMode;
    if (!link.status?.hasWardrobe) { log('La placa aún no tiene la muñeca: la envío'); sendOutfit(); }
  }
});
link.addEventListener('transfer', e => {
  const bar = $('progress'); const p = e.detail.p;
  if (p === null) { bar.hidden = true; renderStatus(); return; }
  bar.hidden = false; bar.firstElementChild.style.width = Math.round(p * 100) + '%';
  $('status').className = 'pill busy'; $('status-text').textContent = `Enviando ${Math.round(p * 100)}%`;
});
$('connect').onclick = async () => {
  if (link.state === 'connected') { link.disconnect(); return; }
  try { await link.connect(); } catch (e) { if (e.name !== 'NotFoundError') { toast(e.message); log(e.message, 'err'); } renderStatus(); }
};

$('poweroff').onclick = () => { if (confirm('¿Apagar la LilyGO? Para encenderla, pulsa el mismo botón que usas para apagarla.')) send('Apagando la LilyGO', () => link.command({ cmd: 'POWER_OFF' })); };

// Envía algo a la placa; un envío cada vez
let busy = false;
async function send(label, fn) {
  if (link.state !== 'connected') { toast('Primero pulsa Conectar'); return false; }
  if (busy) { toast('Espera, estoy enviando…'); return false; }
  busy = true; document.querySelectorAll('.btn.primary, .mode').forEach(b => b.disabled = true);
  try {
    const r = await fn();
    if (r && r.status !== PROTO.status.OK) { toast(`${label}: la placa respondió ${STATUS_TEXT[r.status]}`); return false; }
    toast(`${label} ♥`); return true;
  } catch (e) { toast(`${label}: ${e.message}`); log(`${label}: ${e.message}`, 'err'); return false; }
  finally { busy = false; document.querySelectorAll('.btn.primary, .mode').forEach(b => b.disabled = false); $('fsend').disabled = !photo; }
}

// ---------- pestañas ----------
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('main > .panel').forEach(p => p.hidden = p.id !== b.dataset.tab);
});
document.querySelectorAll('.mode').forEach(b => b.onclick = () => send(b.textContent, () => link.command({ cmd: 'SET_MODE', mode: b.dataset.mode })));
$('color').onchange = e => send('Color de pantalla', () => link.command({ cmd: 'SET_SETTINGS', settings: { colorMode: +e.target.value } }));
let brightT; $('bright').oninput = e => { clearTimeout(brightT); brightT = setTimeout(() => { if (link.state === 'connected' && !busy) link.command({ cmd: 'SET_BRIGHTNESS', value: +e.target.value }).catch(() => {}); }, 300); };

// ---------- armario sencillo ----------
const CAT = { tops: 'Top', bottoms: 'Abajo', shoes: 'Zapatos', outerwear: 'Chaqueta', accessories: 'Accesorio' };
const PICK_ORDER = ['tops', 'bottoms', 'shoes', 'outerwear', 'accessories'];
let manifest, sprites = {}, outfit;
async function loadCatalog() {
  manifest = await (await fetch('catalog/manifest.json')).json();
  const files = [manifest.base, ...manifest.items.map(i => i.file)];
  await Promise.all(files.map(f => new Promise(res => {
    const im = new Image(); im.onload = () => {
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      sprites[f] = { img: im, rgba: g.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }; res();
    }; im.onerror = res; im.src = 'catalog/' + f;
  })));
  outfit = { ...manifest.default_outfit, ...store.get('outfit', {}) };
  const box = $('pickers'); box.innerHTML = '';
  for (const cat of PICK_ORDER) {
    const row = document.createElement('div'); row.className = 'pick';
    row.innerHTML = `<b>${CAT[cat] || cat}</b><button class="btn" aria-label="Anterior">◀</button><span class="name"></span><button class="btn" aria-label="Siguiente">▶</button>`;
    const [prev, name, next] = [row.children[1], row.children[2], row.children[3]];
    const opts = () => { const l = manifest.items.filter(i => i.category === cat).map(i => i.id); return (cat === 'tops' || cat === 'bottoms' || cat === 'shoes') ? l : [null, ...l]; };
    const show = () => { const it = manifest.items.find(i => i.id === outfit[cat]); name.textContent = it ? it.label : '— ninguno —'; };
    const step = d => { const o = opts(); const i = o.indexOf(outfit[cat] ?? null); outfit[cat] = o[(i + d + o.length) % o.length]; show(); drawDoll(); store.set('outfit', outfit); };
    prev.onclick = () => step(-1); next.onclick = () => step(1); show(); box.appendChild(row);
  }
  drawDoll();
}
function drawDoll() {
  const g = $('doll').getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 96, 144);
  for (const l of outfitLayers(manifest, outfit)) if (sprites[l.key]) g.drawImage(sprites[l.key].img, 0, 0);
}
function composeOutfit() {
  const layers = outfitLayers(manifest, outfit);
  const fb = new FB(); renderWardrobe(fb, manifest, layers.map(l => sprites[l.key]).filter(Boolean), layers.filter(l => l.item).map(l => l.item.label));
  return fb.px;
}
async function sendOutfit() {
  if (!manifest) return;
  const kimg = encodeKIMG(composeOutfit(), W, H); const o = { ...outfit };
  return send('Muñeca en la LilyGO', async () => {
    const r = await link.upload('wardrobe.kimg', kimg); if (r.status !== PROTO.status.OK) return r;
    return link.command({ cmd: 'SET_OUTFIT', outfit: o, show: true });
  });
}
$('apply').onclick = sendOutfit;
$('random').onclick = () => {
  for (const cat of manifest.layer_order.slice(1)) {
    const l = manifest.items.filter(i => i.category === cat).map(i => i.id); const opt = cat === 'outerwear' || cat === 'accessories';
    outfit[cat] = opt && Math.random() < 0.5 ? null : l[Math.floor(Math.random() * l.length)];
  }
  store.set('outfit', outfit); loadPickersText(); drawDoll();
};
function loadPickersText() {
  const rows = $('pickers').children; PICK_ORDER.forEach((cat, i) => {
    const it = manifest.items.find(x => x.id === outfit[cat]); rows[i].querySelector('.name').textContent = it ? it.label : '— ninguno —';
  });
}

// ---------- texto ----------
const ICONS = ['♥', '★', '✦', '✿', '🎀', '♪', '☺', '☾'];
for (const c of ICONS) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = c; b.onclick = () => { $('ttext').value += c; textChanged(); }; document.querySelector('.icons').appendChild(b); }
const tfb = new FB(); const tctx = $('tprev').getContext('2d'); const timg = tctx.createImageData(W, H); let player;
function textItem() { return { text: $('ttext').value, fg: $('tfg').value, bg: $('tbg').value, font: 'clasica', size: +$('tsize').value, effect: $('tfx').value, speed: +$('tspeed').value, dur: 5000 }; }
function textChanged() { player = new TextPlayer({ loop: true, items: [textItem()] }); store.set('text', textItem()); }
['ttext', 'tfg', 'tbg', 'tfx', 'tsize', 'tspeed'].forEach(id => $(id).addEventListener('input', textChanged));
const saved = store.get('text', null); if (saved) { $('ttext').value = saved.text; $('tfg').value = saved.fg; $('tbg').value = saved.bg; $('tfx').value = saved.effect; $('tsize').value = saved.size; $('tspeed').value=saved.speed||5; }
textChanged();
(function loop(now) { if (!$('texto').hidden) { player.render(tfb, now); tctx.putImageData(tfb.toImageData(timg), 0, 0); } requestAnimationFrame(loop); })(performance.now());
$('tsend').onclick = () => send('Texto en la LilyGO', () => link.command({ cmd: 'SET_TEXT', playlist: { loop: true, items: [textItem()] }, show: true }));

// ---------- foto ----------
let photo = null, photoBitmap = null;
async function renderPhoto() {
  if (!photoBitmap) return;
  const k = +$('fpix').value; const w = Math.round(W / k), h = Math.round(H / k);
  const small = document.createElement('canvas'); small.width = w; small.height = h; const sg = small.getContext('2d'); sg.fillStyle = '#f9cce9'; sg.fillRect(0, 0, w, h);
  const s = Math.max(w / photoBitmap.width, h / photoBitmap.height);       // recorte centrado, sin deformar
  const dw = photoBitmap.width * s, dh = photoBitmap.height * s; sg.imageSmoothingQuality = 'high';
  sg.drawImage(photoBitmap, (w - dw) / 2, (h - dh) / 2, dw, dh);
  const c = $('fprev'); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data; const fb = new FB(); fb.blitRGBA(d, W, H, 0, 0);
  g.putImageData(fb.toImageData(g.createImageData(W, H)), 0, 0);
  photo = encodeKIMG(fb.px, W, H);
  $('finfo').textContent = `${(photo.length / 1024).toFixed(0)} KB para enviar (más pixel = más ligero). Sustituye a la imagen del armario.`;
  $('fsend').disabled = false;
}
$('ffile').onchange = async e => { const f = e.target.files[0]; if (!f) return; photoBitmap = await createImageBitmap(f); renderPhoto(); };
$('fpix').onchange = renderPhoto;
$('fsend').onclick = () => send('Foto en la LilyGO', async () => {
  const r = await link.upload('wardrobe.kimg', photo); if (r.status !== PROTO.status.OK) return r;
  return link.command({ cmd: 'SET_MODE', mode: 'WARDROBE' });
});

// ---------- arranque ----------
renderStatus();
loadCatalog().catch(e => log('Catálogo: ' + e.message, 'err'));
if (!window.isSecureContext) log('La página no es HTTPS: el Bluetooth no funcionará', 'err');
detectBluetooth().then(b => log(b.source ? `Bluetooth: ${b.source}` : 'Este navegador no tiene Web Bluetooth. En iPhone activa la extensión beacio en Safari.', b.source ? 'ok' : 'warn'));
