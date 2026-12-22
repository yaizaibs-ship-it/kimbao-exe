// Hello Kimbao: mando web. El protocolo está descrito en firmware (kimbao_live.h).
import { getFont, codepoints, glyph, textWidth, drawGlyph, wrap, rgb565, FB } from '../js/core/kfb.js';

const NAME = 'Hello-Kimbao', U = n => `12345678-1234-1234-1234-123456789ab${n}`;
const SVC = U('c'), CARE = U('d'), DATA = U('e'), INFO = U('f');
const BRIDGE = 'https://cdn.beacio.com/@beacio/core@2.1.0/dist/auto.mjs';
const OP = { PET: 0, FRAME: 1, PHOTO: 2, TEXT: 3, OFF: 4 };
const W = 320, H = 170, HEAD = 8;
const $ = id => document.getElementById(id);
const sleepMs = ms => new Promise(r => setTimeout(r, ms));
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// ------------------------------------------------------------ dibujos y textos
const PAL = { r: '#d81b72', w: '#ffffff', g: '#1f8a57', y: '#ffd84d', b: '#5fb4e8', i: '#4a1033', p: '#ff9cc6' };
const ART = {
 heart:['............','..rr....rr..','.rwrr..rrrr.','rwrrrrrrrrrr','rrrrrrrrrrrr','rrrrrrrrrrrr','.rrrrrrrrrr.','..rrrrrrrr..','...rrrrrr...','....rrrr....','.....rr.....','............'],
 berry:['.....gg.....','...gggggg...','..gg.gg.gg..','..rrrrrrrr..','.rryrrrryrr.','.rrrrrrrrrr.','.rrrryrrrrr.','..rrrrrryr..','..rryrrrrr..','...rrrrrr...','....rrrr....','.....rr.....'],
 star:['.....yy.....','.....yy.....','....yyyy....','....yyyy....','yyyyyyyyyyyy','.yyyyyyyyyy.','..yyyyyyyy..','..yyyyyyyy..','..yyyyyyyy..','.yyyy..yyyy.','.yyy....yyy.','.y........y.'],
 bubble:['....bbbb....','..bb....bb..','.b..ww....b.','.b.w......b.','b..w.......b','b..........b','b..........b','b..........b','.b......w.b.','.b.....w..b.','..bb....bb..','....bbbb....'],
 moon:['....iiii....','..iiii......','.iiii.......','.iii........','iiii........','iiii........','iiii........','iiiii......i','.iiiii...ii.','.iiiiiiiiii.','..iiiiiiii..','....iiii....'],
 sun:['.....yy.....','.y...yy...y.','..y......y..','....yyyy....','...yyyyyy...','yy.yyyyyy.yy','yy.yyyyyy.yy','...yyyyyy...','....yyyy....','..y......y..','.y...yy...y.','.....yy.....'],
 off:['............','..pp....pp..','.p..p..p..p.','p....pp....p','p..........p','p..........p','.p........p.','..p......p..','...p....p...','....p..p....','.....pp.....','............']};
function draw(c, n) { const x = c.getContext('2d'); x.clearRect(0, 0, 12, 12); ART[n].forEach((r, j) => [...r].forEach((k, i) => { if (k !== '.') { x.fillStyle = PAL[k]; x.fillRect(i, j, 1, 1); } })); }
// Mismo orden que "mood" en el firmware
const MOODS = [['heart', 'Kimbao está en su jardín.'], ['berry', '¡Qué rica la fresa!'], ['heart', 'Le encantan tus mimos.'], ['star', '¡A jugar!'], ['bubble', 'Baño de burbujas.'], ['moon', 'Zzz… Está recuperando energía.'], ['sun', '¡Buenos días!'], ['moon', 'Está muy cansada para jugar. Ponla a dormir.'], ['berry', 'Está llena, no quiere más.']];
const METERS = [['food', 'Comida'], ['joy', 'Alegría'], ['energy', 'Energía'], ['clean', 'Higiene']];
const ACTS = [['feed', 'Dar de comer', 'berry'], ['pet', 'Acariciar', 'heart'], ['play', 'Jugar', 'star'], ['wash', 'Bañar', 'bubble'], ['sleep', 'Dormir', 'moon']];
for (const [id, label] of METERS) { const d = document.createElement('div'); d.className = 'meter'; d.innerHTML = `<b>${label}</b><div class="bar" id="${id}" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="100">${'<i></i>'.repeat(10)}</div><output>–</output>`; $('meters').append(d); }
for (const [id, label, art] of ACTS) { const b = document.createElement('button'); b.id = id; b.disabled = true; b.innerHTML = '<canvas width="12" height="12" aria-hidden="true"></canvas><span></span>'; b.lastChild.textContent = label; draw(b.firstChild, art); b.onclick = () => act(id); $('acts').append(b); }
draw($('mood'), 'off');

// ------------------------------------------------------------ Bluetooth
let device = null, care = null, data = null, info = null, want = false, session = 0;
let chain = Promise.resolve(), timer = 0, sleeping = false, tab = 'care', busy = false;
let version = 0, mtu = 23, cap = 0, fast = true, nextId = 0;
const acks = new Map();
const queue = fn => { const p = chain.then(fn); chain = p.catch(() => {}); return p; };   // una operación cada vez
const limit = (p, ms, what = 'La LilyGO no responde.') => { let t; return Promise.race([p, new Promise((_, no) => t = setTimeout(() => no(new Error(what)), ms))]).finally(() => clearTimeout(t)); };
function status(kind, text) { $('status').className = kind; $('status').lastChild.textContent = text; }
function fail(text) { $('error').hidden = !text; $('error').textContent = text || ''; }
const REASONS = {
  missing: 'El móvil no encuentra la cámara, la foto ni el texto en la placa. Si ya has instalado el firmware nuevo, apaga y enciende el Bluetooth del móvil, recarga esta página y vuelve a conectar.',
  memory: 'La placa no tiene memoria libre para la cámara, la foto y el texto. Activa la PSRAM en el proyecto de Schematik y vuelve a instalarlo.',
};
const BEFORE = 'La placa no lleva la última versión (la 4). Instálala desde Schematik para tener todas las animaciones y el botón de apagar.';
let OLD = REASONS.missing, mute = false;

function refresh() {
  const on = !!care;
  for (const [id] of ACTS) $(id).disabled = !on || (sleeping && id !== 'sleep');
  $('connect').hidden = on; $('bye').hidden = !on;
  $('photogo').disabled = !data || !photo.img || busy; $('textgo').disabled = !data || busy || !$('msg').value.trim();
}
function show(text) {
  const v = text.replace(/\0/g, '').trim().split(',').map(Number);
  if (v.length !== 6 || v.some(n => !Number.isInteger(n))) throw new Error('La placa ha respondido algo que no entiendo. ¿Lleva el firmware de Hello Kimbao?');
  METERS.forEach(([id], k) => { const b = $(id); b.classList.toggle('low', v[k] < 25); b.setAttribute('aria-valuenow', v[k]); [...b.children].forEach((s, i) => s.classList.toggle('f', v[k] > i * 10)); b.nextElementSibling.textContent = v[k]; });
  sleeping = v[4] === 1;
  const [art, line] = MOODS[v[5]] || MOODS[0]; draw($('mood'), art); if ($('say').textContent !== line) $('say').textContent = line;
  $('sleep').lastChild.textContent = sleeping ? 'Despertar' : 'Dormir'; draw($('sleep').firstChild, sleeping ? 'sun' : 'moon');
  refresh();
}
const text8 = d => new TextDecoder().decode(d);
const readCare = () => queue(async () => { if (care) show(text8(await limit(care.readValue(), 6000))); });
const readInfo = () => queue(async () => {
  if (!info) return;
  const v = text8(await limit(info.readValue(), 6000)).replace(/\0/g, '').split(',').map(Number);
  version = v[0]; $('fw').textContent = `Versión ${version} instalada en la placa.`; $('fw').hidden = false; $('off').hidden = version < 4 || !care;
  setMode(v[1]); if (v[2] >= 23) mtu = v[2]; cap = v[3] || 0;
});
function setMode(m) { $('home').hidden = !m || !care; }

async function act(cmd) {
  fail('');
  try {
    await queue(async () => { if (!care) throw new Error('Se ha perdido la conexión.'); const b = new TextEncoder().encode(cmd); await limit(care.writeValueWithResponse ? care.writeValueWithResponse(b) : care.writeValue(b), 6000); });
    setMode(0); await readCare();
  } catch (e) { if (want) fail('No he podido enviar la orden. ' + e.message); }
}
function poll(s) {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    if (s !== session || !care) return;
    if (!document.hidden && tab === 'care' && !busy) try { await readCare(); if (info) await readInfo(); } catch (e) { console.warn(e); }
    poll(s);
  }, 1200);
}

// Envía un mensaje en paquetes. Se resuelve cuando ha salido; .done, cuando la placa lo confirma.
async function post(op, bytes, ms) {
  if (!data) throw new Error('No hay conexión.');
  const id = nextId = (nextId + 1) & 255, total = bytes.length, size = Math.max(12, Math.min(mtu - 3, 512) - HEAD);
  let end; const done = new Promise(r => end = r);
  const t = setTimeout(() => { acks.delete(id); end(false); }, ms);
  acks.set(id, ok => { clearTimeout(t); acks.delete(id); end(ok); });
  const quick = fast && data.properties?.writeWithoutResponse && data.writeValueWithoutResponse;
  for (let off = 0; off < Math.max(1, total); off += size) {
    const part = bytes.subarray(off, off + size), p = new Uint8Array(HEAD + part.length);
    p.set([op, id, off & 255, off >> 8 & 255, off >> 16, total & 255, total >> 8 & 255, total >> 16]); p.set(part, HEAD);
    await queue(() => { if (!data) throw new Error('Se ha perdido la conexión.'); return limit(quick ? data.writeValueWithoutResponse(p) : data.writeValueWithResponse ? data.writeValueWithResponse(p) : data.writeValue(p), 6000); });
  }
  if (mute) acks.get(id)?.(true);
  return { done };
}
async function deliver(op, bytes) {               // foto y texto: se reintenta hasta confirmarlo
  for (let i = 0; i < 3; i++) { const m = await post(op, bytes, 10000); if (await m.done) return; fast = false; }
  throw new Error('La LilyGO no lo ha confirmado.');
}
async function push(button, label, op, make) {
  if (!data) { fail(care ? OLD : 'Conecta primero la LilyGO.'); return; }
  fail(''); busy = true; refresh(); const before = button.textContent; button.textContent = 'Enviando…';
  try { await deliver(op, await make()); button.textContent = label; setMode(1); await sleepMs(1200); }
  catch (e) { if (want) fail('No se ha podido enviar. ' + e.message); }
  finally { busy = false; button.textContent = before; refresh(); }
}

async function open() {
  const s = ++session; chain = Promise.resolve(); acks.clear();
  const server = await limit(device.gatt.connect(), 15000);
  const svc = await limit(server.getPrimaryService(SVC), 10000);
  const c = await limit(svc.getCharacteristic(CARE), 10000);
  let d = null, n = null, quiet = false; OLD = REASONS.missing;
  try {
    d = await limit(svc.getCharacteristic(DATA), 6000); n = await limit(svc.getCharacteristic(INFO), 6000);
    n.addEventListener('characteristicvaluechanged', e => { const v = e.target.value; if (v?.byteLength === 4 && v.getUint8(0) <= OP.OFF) acks.get(v.getUint8(1))?.(v.getUint8(2) === 0); });
    // Sin avisos de la placa también se puede enviar: vale la confirmación de cada paquete.
    try { await limit(n.startNotifications(), 6000); } catch (e) { console.warn('Sin avisos', e); quiet = true; }
  } catch (e) { console.warn('Sin cámara, foto ni texto', e); d = n = null; }
  if (s !== session) return;
  care = c; data = d; info = n; mute = quiet; fast = !quiet;
  await readCare(); if (info) await readInfo();
  if (data && !cap) { data = null; OLD = REASONS.memory; }
  status('on', 'Conectada'); fail(info && version < 4 ? BEFORE : data || tab === 'care' ? '' : OLD); refresh(); poll(s);
}
function closed() {
  if (!care) return;
  care = data = info = null; $('fw').hidden = $('off').hidden = true; session++; clearTimeout(timer); [...acks.values()].forEach(f => f(false));
  setMode(0); refresh(); draw($('mood'), 'off');
  if (want) retry(1); else { status('', 'Sin conectar'); $('say').textContent = 'Hasta luego.'; }
}
async function retry(n) {
  status('busy', 'Reconectando…'); $('say').textContent = 'Se ha perdido la señal. Acércate a la LilyGO.'; $('connect').disabled = true;
  await sleepMs(1000 * n);
  if (!want) { $('connect').disabled = false; return; }
  try { await open(); $('connect').disabled = false; }
  catch (e) {
    care = data = info = null; if (n < 4) return retry(n + 1);
    want = false; $('connect').disabled = false; refresh(); status('', 'Sin conectar'); $('say').textContent = 'No la encuentro. Pulsa Conectar para volver a buscarla.';
  }
}
$('connect').onclick = async () => {
  fail('');
  if (!navigator.bluetooth) { fail(ios ? 'Safari necesita la extensión Beacio para usar Bluetooth. Actívala, da permiso a esta página y recárgala.' : 'Este navegador no permite usar Bluetooth. Abre la página en Chrome o Edge.'); $('help').open = true; return; }
  try {
    $('connect').disabled = true; status('busy', 'Buscando…');
    const d = await navigator.bluetooth.requestDevice({ filters: [{ name: NAME }, { services: [SVC] }], optionalServices: [SVC] });
    if (d !== device) { device?.removeEventListener('gattserverdisconnected', closed); device = d; d.addEventListener('gattserverdisconnected', closed); }
    want = true; status('busy', 'Conectando…'); await open();
  } catch (e) {
    want = false; care = data = info = null; session++; refresh(); status('', 'Sin conectar'); try { device?.gatt?.disconnect(); } catch { }
    if (e.name !== 'NotFoundError' && e.name !== 'AbortError') fail('No se ha podido conectar. ' + e.message);
  } finally { $('connect').disabled = false; }
};
$('bye').onclick = () => { want = false; stopCam(false); try { device.gatt.disconnect(); } catch { } closed(); };
$('off').onclick = async () => {
  if (!confirm('¿Apagar la LilyGO? Para encenderla, pulsa el botón con el que le das de comer.')) return;
  fail(''); $('off').disabled = true;
  try {
    stopCam(false); await sleepMs(150); await deliver(OP.OFF, new Uint8Array(0));
    want = false; try { device.gatt.disconnect(); } catch { } closed();
    status('', 'Apagada'); $('say').textContent = 'Buenas noches. Para encenderla, pulsa el botón de la LilyGO.'; draw($('mood'), 'moon');
  } catch (e) { fail('No se ha podido apagar. ' + e.message); }
  finally { $('off').disabled = false; }
};
$('home').onclick = async () => { try { await deliver(OP.PET, new Uint8Array(0)); setMode(0); } catch (e) { fail(e.message); } };

// ------------------------------------------------------------ pestañas
const view = $('view'), vx = view.getContext('2d', { willReadFrequently: true });
const blank = () => { vx.fillStyle = '#2b0a1e'; vx.fillRect(0, 0, W, H); };
const seg = (id, fn) => { const bs = [...$(id).children]; bs.forEach(b => b.onclick = () => { bs.forEach(x => x.setAttribute('aria-pressed', x === b)); fn?.(b.dataset.v); }); return () => bs.find(b => b.getAttribute('aria-pressed') === 'true').dataset.v; };
for (const b of document.querySelectorAll('[role=tab]')) b.onclick = () => {
  if (cam.on) stopCam(true);
  tab = b.id.slice(2);
  for (const x of document.querySelectorAll('[role=tab]')) { const me = x === b; x.setAttribute('aria-selected', me); $(x.id.slice(2)).hidden = !me; }
  $('lcd').hidden = tab === 'care'; blank();
  if (tab === 'photo') drawPhoto(); if (tab === 'text') startText();
  fail(care && !data && tab !== 'care' ? OLD : '');
};

// ------------------------------------------------------------ cámara en directo
const cam = { on: false, front: true, run: 0, stream: null, lock: null }, video = document.createElement('video');
video.playsInline = true; video.muted = true; video.setAttribute('playsinline', '');
const prio = seg('prio');
const SIZES = [[160, 86], [240, 128], [320, 170]];
const frameCanvas = document.createElement('canvas'), fx = frameCanvas.getContext('2d');
function cover(ctx, src, sw, sh, w, h, mirror) {
  const k = Math.max(w / sw, h / sh), cw = w / k, ch = h / k;
  ctx.save(); if (mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); }
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, w, h); ctx.restore();
}
const jpeg = (c, q) => new Promise((ok, no) => c.toBlob(b => b ? b.arrayBuffer().then(a => ok(new Uint8Array(a))) : no(new Error('No se ha podido preparar la imagen.')), 'image/jpeg', q));

async function startCam() {
  const run = ++cam.run; fail('');
  try {
    cam.stream?.getTracks().forEach(t => t.stop());
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: cam.front ? 'user' : 'environment', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
    if (run !== cam.run) { s.getTracks().forEach(t => t.stop()); return; }
    cam.stream = s; video.srcObject = s; await video.play();
  } catch (e) {
    stopCam(false); fail(e.name === 'NotAllowedError' ? 'No hay permiso para usar la cámara. Actívalo en los ajustes de esta página.' : 'No se puede abrir la cámara. ' + e.message); return;
  }
  cam.on = true; $('camgo').textContent = 'Apagar cámara';
  navigator.wakeLock?.request('screen').then(l => { if (cam.on) cam.lock = l; else l.release(); }).catch(() => {});
  (function paint() { if (run !== cam.run) return; if (video.videoWidth) cover(vx, video, video.videoWidth, video.videoHeight, W, H, cam.front); requestAnimationFrame(paint); })();
  stream(run);
}
// Regula tamaño y compresión para mantener los fotogramas por segundo que permite el Bluetooth.
async function stream(run) {
  let step = 1, q = .6, rate = 0, bad = 0, fps = 0, last = 0, waiting = Promise.resolve(true);
  while (run === cam.run) {
    if (!data || !video.videoWidth) { $('caminfo').textContent = data ? 'Abriendo cámara…' : care ? OLD : 'Conecta la LilyGO para enviarle la imagen.'; await sleepMs(300); last = 0; continue; }
    try {
      const [w, h] = SIZES[step]; if (frameCanvas.width !== w || frameCanvas.height !== h) { frameCanvas.width = w; frameCanvas.height = h; }
      cover(fx, video, video.videoWidth, video.videoHeight, w, h, cam.front);
      const bytes = await jpeg(frameCanvas, q);
      const m = await post(OP.FRAME, bytes, 2500);
      const ok = await waiting;                    // como mucho un fotograma por delante
      if (run !== cam.run) { waiting = m.done; break; }
      waiting = m.done;
      if (!ok) { if (++bad >= 2 && fast) { fast = false; bad = 0; } } else bad = 0;
      const now = performance.now();
      if (last) { const dt = (now - last) / 1000; rate = rate ? rate * .8 + bytes.length / dt * .2 : bytes.length / dt; fps = fps ? fps * .85 + .15 / dt : 1 / dt; }
      last = now;
      if (rate) {
        const use = bytes.length / (rate / (prio() === 'fluid' ? 15 : 7));
        if (use > 1.1) { q -= .05; if (q < .35) { if (step) { step--; q = .6; } else q = .35; } }
        else if (use < .85) { q += .03; if (q > .82) { if (step < 2) { step++; q = .5; } else q = .82; } }
      }
      $('caminfo').textContent = `En directo: ${Math.round(fps) || '–'} imágenes por segundo, a ${w} × ${h}.`;
      const spare = 33 - (performance.now() - now); if (fps > 28 && spare > 0) await sleepMs(spare);
    } catch (e) { console.warn(e); last = 0; await sleepMs(400); }
  }
  await waiting;
}
async function stopCam(home) {
  const was = cam.on; cam.on = false; cam.run++; cam.stream?.getTracks().forEach(t => t.stop()); cam.stream = null; video.srcObject = null;
  cam.lock?.release().catch(() => {}); cam.lock = null;
  $('camgo').textContent = 'Encender cámara'; $('caminfo').textContent = 'La imagen llega en directo a la LilyGO mientras esta página esté abierta.';
  if (tab === 'cam') blank();
  if (was && home && data) try { await sleepMs(150); if (!cam.on) await deliver(OP.PET, new Uint8Array(0)); } catch (e) { console.warn(e); }
}
$('camgo').onclick = () => cam.on ? stopCam(true) : startCam();
$('flip').onclick = () => { cam.front = !cam.front; $('flip').textContent = cam.front ? 'Cambiar a la cámara trasera' : 'Cambiar a la cámara frontal'; if (cam.on) startCam(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && cam.on) stopCam(true); });

// ------------------------------------------------------------ foto
const photo = { img: null, x: 0, y: 0 };
const fit = seg('fit', () => { $('zoom').value = 1; photo.x = photo.y = 0; drawPhoto(); });
function drawPhoto() {
  if (tab !== 'photo') return;
  if (!photo.img) { blank(); return; }
  const { width: iw, height: ih } = photo.img, whole = fit() === 'whole';
  const k = (whole ? Math.min : Math.max)(W / iw, H / ih) * $('zoom').value, w = iw * k, h = ih * k;
  const mx = Math.max(0, (w - W) / 2), my = Math.max(0, (h - H) / 2);
  photo.x = Math.max(-mx, Math.min(mx, photo.x)); photo.y = Math.max(-my, Math.min(my, photo.y));
  vx.fillStyle = '#ffd3e6'; vx.fillRect(0, 0, W, H); vx.imageSmoothingEnabled = true; vx.imageSmoothingQuality = 'high';
  vx.drawImage(photo.img, (W - w) / 2 + photo.x, (H - h) / 2 + photo.y, w, h);
}
$('file').onchange = async e => {
  const f = e.target.files[0]; if (!f) return; fail('');
  const im = new Image(), url = URL.createObjectURL(f);
  try {
    im.src = url; await im.decode();
    // Se reduce por pasos: así la foto queda nítida en 320 × 170 y no gasta memoria del móvil.
    const c = document.createElement('canvas'); let k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight));
    c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
    photo.img = c; photo.x = photo.y = 0; $('zoom').value = 1; $('photoform').hidden = false; drawPhoto(); refresh();
  } catch { fail('No puedo abrir esa imagen. Prueba con otra en JPG o PNG.'); }
  finally { URL.revokeObjectURL(url); e.target.value = ''; }
};
$('zoom').oninput = drawPhoto;
let drag = null;
view.onpointerdown = e => { if (tab === 'photo' && photo.img) { drag = [e.clientX, e.clientY]; view.setPointerCapture(e.pointerId); } };
view.onpointermove = e => { if (!drag) return; const k = W / view.clientWidth; photo.x += (e.clientX - drag[0]) * k; photo.y += (e.clientY - drag[1]) * k; drag = [e.clientX, e.clientY]; drawPhoto(); };
view.onpointerup = view.onpointercancel = () => drag = null;
$('photogo').onclick = () => push($('photogo'), 'Foto en pantalla', OP.PHOTO, async () => {
  for (let q = .93; ; q -= .08) { const b = await jpeg(view, q); if (b.length <= cap || q < .3) return b; }
});

// ------------------------------------------------------------ texto (mismas cuentas que el firmware)
const effect = seg('effect', () => startText()), font = seg('font', () => startText());
const FONTS = ['clasica', 'bloque'], fb = new FB(), pixels = vx.createImageData(W, H);
let job = null;
const clean = s => s.replace(/\r/g, '').replace(/[\u200d\ufe0f]/g, '').trim();
const height = (n, f, s) => n * (f.h + 1) * s - s;
function layout() {
  const loop = effect() === 'loop', f = getFont(FONTS[font()]), raw = clean($('msg').value);
  const cps = codepoints(loop ? raw.replace(/\n/g, ' ') : raw), fg = rgb565($('fg').value), bg = rgb565($('bg').value);
  let size = +$('size').value, lines = null;
  if (!loop && cps.length) {
    // El mayor tamaño en el que cabe todo sin partir palabras; si no hay, el mayor en el que cabe.
    const words = raw.split(/\s+/).map(codepoints); let any = 0, whole = 0;
    for (let s = 20; s >= 1 && !whole; s--) if (height(wrap(f, cps, s, W - 12).length, f, s) <= H - 12) { any ||= s; if (words.every(w => textWidth(f, w, s) <= W - 12)) whole = s; }
    size = whole >= 2 ? whole : any || 1; lines = wrap(f, cps, size, W - 12);
  }
  return { loop, f, cps, raw: loop ? raw.replace(/\n/g, ' ') : raw, fg, bg, size, speed: +$('speed').value, lines, width: textWidth(f, cps, size), t0: performance.now() };
}
function paintText(j, ms) {
  fb.fill(j.bg);
  if (j.loop && j.width) {
    const span = j.width + Math.max(48, 8 * j.size), off = Math.floor(ms * j.speed / 1000) % span, y = Math.floor((H - j.f.h * j.size) / 2);
    for (let x = 16 - off; x < W; x += span) { let gx = x; for (const c of j.cps) { const a = glyph(j.f, c)[1] * j.size; if (gx + a > 0) drawGlyph(fb, j.f, c, gx, y, j.size, j.fg); gx += a; if (gx >= W) break; } }
  } else if (j.lines) {
    let y = Math.trunc((H - height(j.lines.length, j.f, j.size)) / 2);
    for (const l of j.lines) { let x = Math.trunc((W - textWidth(j.f, l, j.size)) / 2); for (const c of l) { drawGlyph(fb, j.f, c, x, y, j.size, j.fg); x += glyph(j.f, c)[1] * j.size; } y += (j.f.h + 1) * j.size; }
  }
  vx.putImageData(fb.toImageData(pixels), 0, 0);
}
function startText() {
  const first = !job; job = layout(); $('looponly').hidden = !job.loop;
  const lost = job.cps.some(c => c !== 10 && !job.f.glyphs[c]);
  $('textnote').hidden = !lost; $('textnote').textContent = 'Los emojis y algunos símbolos salen como «?» en la LilyGO. El corazón ♥ sí funciona.';
  refresh();
  if (first) (function tick() { if (tab !== 'text') { job = null; return; } paintText(job, performance.now() - job.t0); requestAnimationFrame(tick); })();
}
for (const id of ['msg', 'size', 'speed', 'fg', 'bg']) $(id).addEventListener('input', startText);
$('textgo').onclick = () => push($('textgo'), 'Texto en pantalla', OP.TEXT, async () => {
  const j = layout(), t = new TextEncoder().encode(j.raw), b = new Uint8Array(8 + t.length);
  b.set([j.loop ? 1 : 0, +font(), j.size, j.speed, j.fg & 255, j.fg >> 8, j.bg & 255, j.bg >> 8]); b.set(t, 8); return b;
});

blank(); refresh();
// Puente de Beacio: solo hace falta en iPhone y iPad
if (!navigator.bluetooth && (ios || navigator.beacio || navigator.webble)) import(BRIDGE).catch(e => console.warn('Beacio', e));
