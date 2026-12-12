// Enlace Web Bluetooth con la LilyGO (protocolo en docs/PROTOCOL.md).
// Funciona con Web Bluetooth nativo (Chrome/Edge/Android) y en iPhone con la extensión
// de Safari "beacio" (WebBLE), que expone navigator.bluetooth. Nada se simula: cada
// comando espera el RESULT real de la placa.
import { PROTO } from './protocol_gen.js';
import { crc32 } from './core/krle.js';

const OP = PROTO.ops, ST = PROTO.status;
export const STATUS_TEXT = Object.fromEntries(Object.entries(ST).map(([k, v]) => [v, k]));
const enc = new TextEncoder(), dec = new TextDecoder();
// Web Bluetooth no admite escrituras de más de 512 bytes aunque el MTU negociado sea mayor (iPhone: 517)
const MAX_WRITE = 512, DATA_HDR = 7;
// Puente oficial de beacio para páginas que usan navigator.bluetooth (solo se carga si hace falta)
export const BEACIO_BRIDGE = 'https://cdn.beacio.com/@beacio/core@2.1.0/dist/auto.mjs';

export async function detectBluetooth() {
  const info = { secure: window.isSecureContext, ios: /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), source: null, available: false };
  if (!navigator.bluetooth && (navigator.beacio || navigator.webble)) {
    try { await import(BEACIO_BRIDGE); } catch (e) { info.bridgeError = String(e.message || e); }
  }
  if (!navigator.bluetooth && info.ios) {
    try { await import(BEACIO_BRIDGE); } catch (e) { info.bridgeError = String(e.message || e); }
  }
  if (navigator.bluetooth) {
    info.source = (navigator.beacio || navigator.webble) ? 'beacio (Safari iOS)' : 'Web Bluetooth del navegador';
    try { info.available = navigator.bluetooth.getAvailability ? await navigator.bluetooth.getAvailability() : true; } catch { info.available = true; }
  }
  return info;
}

const le16 = (b, o) => b[o] | (b[o + 1] << 8);
const le32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;

export class KimbaoLink extends EventTarget {
  constructor() {
    super();
    this.device = null; this.rx = null; this.tx = null; this.state = 'disconnected';
    this.seq = 0; this.pending = new Map(); this.events = []; this.chain = Promise.resolve();
    this.msgChain = Promise.resolve(); this.autoReconnect = true; this.userDisconnect = false; this.maxChunk = 13;
    this.useNR = false; this.status = null;
    this.fastWrites = true;   // escritura sin respuesta + ventana; si falla, pasa sola a la segura
  }
  _set(state, detail) { this.state = state; this.dispatchEvent(new CustomEvent('state', { detail: { state, ...detail } })); }
  _log(text, kind = 'info') { this.dispatchEvent(new CustomEvent('log', { detail: { text, kind, t: new Date() } })); }

  async connect() {
    if (!navigator.bluetooth) throw new Error('Este navegador no tiene Web Bluetooth. En iPhone activa la extensión beacio en Safari (aA → Gestionar extensiones).');
    // requestDevice debe llamarse directamente desde el toque del usuario
    this.device = await navigator.bluetooth.requestDevice({
      filters: [{ name: PROTO.name }, { namePrefix: 'KIMBAO' }, { services: [PROTO.service_uuid] }],
      optionalServices: [PROTO.service_uuid],
    });
    this.device.addEventListener('gattserverdisconnected', () => this._onDisconnected());
    await this._open();
  }
  async reconnect() {
    if (!this.device) {
      if (navigator.bluetooth?.getDevices) {
        const list = await navigator.bluetooth.getDevices();
        this.device = list.find(d => d.name === PROTO.name) || null;
        if (this.device) this.device.addEventListener('gattserverdisconnected', () => this._onDisconnected());
      }
      if (!this.device) throw new Error('No hay placa recordada: pulsa «Buscar dispositivo».');
    }
    await this._open();
  }
  async _open() {
    this.userDisconnect = false; this._set('connecting', { name: this.device.name });
    const server = await this.device.gatt.connect();
    const svc = await server.getPrimaryService(PROTO.service_uuid);
    this.rx = await svc.getCharacteristic(PROTO.rx_uuid);
    this.tx = await svc.getCharacteristic(PROTO.tx_uuid);
    this.canNR = !!(this.rx.properties?.writeWithoutResponse && this.rx.writeValueWithoutResponse);
    this.useNR = this.fastWrites && this.canNR;
    this._onNotify = e => this._notify(new Uint8Array(e.target.value.buffer, e.target.value.byteOffset, e.target.value.byteLength));
    this.tx.addEventListener('characteristicvaluechanged', this._onNotify);
    await this.tx.startNotifications();
    this._set('handshake', { name: this.device.name });
    const hello = await this.command({ cmd: 'HELLO' });
    if (hello.status !== ST.OK) throw new Error('La placa no respondió al saludo');
    this.status = hello.json; this.maxChunk = Math.max(13, Math.min((hello.json?.mtu || 23) - 3, MAX_WRITE) - DATA_HDR);
    this._set('connected', { name: this.device.name, status: this.status });
    this._log(`Conectada a ${this.device.name} · fw ${this.status?.fw} · MTU ${this.status?.mtu} · escritura ${this.useNR ? 'rápida (sin respuesta) + ventana' : 'con confirmación (segura)'}`, 'ok');
  }
  disconnect() {
    this.userDisconnect = true;
    if (this.device?.gatt?.connected) this.device.gatt.disconnect(); else this._onDisconnected();
  }
  _onDisconnected() {
    for (const [, p] of this.pending) p.reject(new Error('Bluetooth desconectado'));
    this.pending.clear(); this.rx = this.tx = null;
    this._set('disconnected', { name: this.device?.name });
    this._log('Placa desconectada', 'warn');
    if (this.autoReconnect && !this.userDisconnect && this.device) this._retry(1);
  }
  async _retry(n) {
    if (n > 6 || this.userDisconnect || this.state === 'connected') return;
    const wait = Math.min(15000, 1000 * 2 ** (n - 1));
    this._set('reconnecting', { attempt: n, wait });
    await new Promise(r => setTimeout(r, wait));
    try { await this._open(); } catch (e) { this._log(`Reconexión ${n} fallida: ${e.message}`, 'warn'); this._retry(n + 1); }
  }

  // ---- escritura serializada (Web Bluetooth no admite operaciones GATT simultáneas) ----
  _write(bytes, fast = false) {
    const run = async () => {
      if (!this.rx) throw new Error('Sin conexión');
      if (fast && this.useNR) return this.rx.writeValueWithoutResponse(bytes);
      if (this.rx.writeValueWithResponse) return this.rx.writeValueWithResponse(bytes);
      return this.rx.writeValue(bytes);
    };
    const p = this.chain.then(run, run); this.chain = p.catch(() => {}); return p;
  }
  _notify(b) {
    const op = b[0], id = le16(b, 1);
    if (op === OP.EVENT) {
      this.events.push(b.slice(5)); if (b[4]) { const j = this._joinJSON(this.events); this.events = []; if (j) { this.status = j; this.dispatchEvent(new CustomEvent('device-event', { detail: j })); } }
      return;
    }
    const p = this.pending.get(id); if (!p) return;
    if (op === OP.READY) p.onReady?.(le16(b, 3));
    else if (op === OP.PROGRESS) p.onProgress?.(le32(b, 3), b[7]);
    else if (op === OP.REPLY) { p.parts.push(b.slice(5)); }
    else if (op === OP.RESULT) { this.pending.delete(id); p.resolve({ status: b[3], json: this._joinJSON(p.parts), raw: p.parts }); }
  }
  _joinJSON(parts) {
    if (!parts.length) return null;
    const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
    try { return JSON.parse(dec.decode(all)); } catch { return null; }
  }
  _waitFor(p, what, ms) {
    return new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error(`Tiempo agotado esperando ${what}`)), ms);
      p.wake = v => { clearTimeout(t); res(v); }; p.fail = e => { clearTimeout(t); rej(e); };
    });
  }

  // ---- mensaje genérico fragmentado: BEGIN → DATA… (ventana) → END → RESULT ----
  async _message(kind, name, payload, onProgress) {
    const run = () => this._messageOnce(kind, name, payload, onProgress);
    const p = this.msgChain.then(run, run); this.msgChain = p.catch(() => {}); return p;
  }
  async _messageOnce(kind, name, payload, onProgress) {
    let last;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const r = await this._transfer(kind, name, payload, onProgress);
        if (r.status === ST.CRC_MISMATCH || r.status === ST.BAD_LENGTH || r.status === ST.OUT_OF_ORDER) { last = r; if (this.useNR) { this.useNR = false; this._log('Paquetes perdidos con la escritura rápida: paso a la segura', 'warn'); } this._log(`Reintento ${attempt}: ${STATUS_TEXT[r.status]}`, 'warn'); continue; }
        return r;
      } catch (e) {
        last = e; if (!this.rx) throw e;
        if (this.useNR) { this.useNR = false; this._log('La escritura rápida falló: sigo con la segura (con confirmación)', 'warn'); }
        this._log(`Reintento ${attempt}: ${e.message}`, 'warn');
      }
    }
    if (last instanceof Error) throw last; return last;
  }
  async _transfer(kind, name, payload, onProgress) {
    if (!this.rx) throw new Error('No hay ninguna placa conectada');
    const id = (this.seq = (this.seq % 65535) + 1);
    const nameB = enc.encode(name || '').slice(0, 31);
    const begin = new Uint8Array(13 + nameB.length); const dv = new DataView(begin.buffer);
    begin[0] = OP.BEGIN; dv.setUint16(1, id, true); begin[3] = kind; dv.setUint32(4, payload.length, true);
    dv.setUint32(8, crc32(payload), true); begin[12] = nameB.length; begin.set(nameB, 13);
    const P = { parts: [] }; let ready = null, acked = 0, gap = null;
    const result = new Promise((resolve, reject) => { P.resolve = resolve; P.reject = reject; });
    P.onReady = mc => { ready = mc; P.wake?.(mc); };
    P.onProgress = (got, flag) => { acked = got; if (flag) gap = got; onProgress?.(got / payload.length); P.wake?.(got); };
    this.pending.set(id, P);
    result.then(() => P.wake?.(), () => {});
    try {
      await this._write(begin);
      const early = await Promise.race([this._waitFor(P, 'READY', 6000), result.then(r => ({ early: r }))]);
      if (early && early.early) return early.early;
      const chunk = Math.max(13, Math.min(ready || this.maxChunk, MAX_WRITE - DATA_HDR));
      let off = 0, rewoundTo = -1; const total = payload.length;
      // Ventana deslizante: como mucho PROTO.window bytes sin confirmar. Si la placa avisa de un hueco
      // (PROGRESS con flag=1), se retrocede a su última posición válida y se reenvía desde ahí.
      while (acked < total) {
        if (gap !== null) { const g = gap; gap = null; if (g !== rewoundTo) { rewoundTo = g; off = g; } }
        if (off < total && off - acked < PROTO.window) {
          const n = Math.min(chunk, total - off);
          const pkt = new Uint8Array(7 + n); const v = new DataView(pkt.buffer);
          pkt[0] = OP.DATA; v.setUint16(1, id, true); v.setUint32(3, off, true); pkt.set(payload.subarray(off, off + n), 7);
          await this._write(pkt, true); off += n; continue;
        }
        await this._waitFor(P, 'confirmación de bloque', 8000);
      }
      const end = new Uint8Array(3); end[0] = OP.END; new DataView(end.buffer).setUint16(1, id, true);
      await this._write(end);
      const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('La placa no confirmó el comando')), 15000));
      return await Promise.race([result, timeout]);
    } catch (e) {
      this.pending.delete(id);
      try { const ab = new Uint8Array(3); ab[0] = OP.ABORT; new DataView(ab.buffer).setUint16(1, id, true); if (this.rx) await this._write(ab); } catch { }
      throw e;
    }
  }

  async command(obj, onProgress) {
    const t0 = performance.now();
    const r = await this._message(PROTO.kinds.COMMAND, '', enc.encode(JSON.stringify(obj)), onProgress);
    const ok = r.status === ST.OK;
    if (ok && r.json && r.json.config) this.status = r.json;
    this._log(`${obj.cmd} → ${ok ? 'OK' : STATUS_TEXT[r.status]} (${Math.round(performance.now() - t0)} ms)`, ok ? 'ok' : 'err');
    return r;
  }
  cameraFrame(bytes) {
    return this._message(PROTO.kinds.RESOURCE,'cam565',bytes);
  }
  async upload(name, bytes, onProgress) {
    const t0 = performance.now();
    const emit = p => { onProgress?.(p); this.dispatchEvent(new CustomEvent('transfer', { detail: { name, p } })); };
    this._log(`Enviando ${name} (${(bytes.length / 1024).toFixed(1)} KB)…`);
    const r = await this._message(PROTO.kinds.RESOURCE, name, bytes, emit).finally(() => this.dispatchEvent(new CustomEvent('transfer', { detail: { name, p: null } })));
    const ok = r.status === ST.OK; const s = (performance.now() - t0) / 1000;
    this._log(`Recurso ${name} (${(bytes.length / 1024).toFixed(1)} KB) → ${ok ? 'OK' : STATUS_TEXT[r.status]} · ${s.toFixed(1)} s · ${(bytes.length / 1024 / s).toFixed(1)} KB/s`, ok ? 'ok' : 'err');
    return r;
  }
}
