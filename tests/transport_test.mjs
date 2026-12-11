// Banco de pruebas: KimbaoLink (web) contra una réplica JS de RxCB del firmware (link.cpp).
// Inyecta pérdidas de paquetes y corrupción para verificar ventana, huecos, CRC y reintentos.
globalThis.window = globalThis;
const { KimbaoLink } = await import('../webapp/js/ble.js');
const { crc32, encodeKIMG } = await import('../webapp/js/core/krle.js');
const { PROTO } = await import('../webapp/js/protocol_gen.js');
const OP = PROTO.ops, ST = PROTO.status;
function makeDevice({ mtu = 185, dropEvery = 0, corruptFirst = false }) {
  const tx = new EventTarget(); let rx = null; let nWrites = 0, corrupted = false; const stats = { drops: 0, msgs: 0 };
  const notify = b => setTimeout(() => { const ev = new Event('characteristicvaluechanged'); Object.defineProperty(ev, 'target', { value: { value: new DataView(b.buffer) } }); tx.dispatchEvent(ev); }, 1);
  const put16 = (a, o, v) => { a[o] = v & 255; a[o + 1] = v >> 8; };
  const send = (op, id, rest = []) => { const b = new Uint8Array(3 + rest.length); b[0] = op; put16(b, 1, id); b.set(rest, 3); notify(b); };
  const progress = (id, got, flag) => send(OP.PROGRESS, id, [got & 255, (got >> 8) & 255, (got >> 16) & 255, got >>> 24, flag]);
  const parts = (id, s) => { const by = new TextEncoder().encode(s); const room = mtu - 3 - 5; let off = 0, seq = 0; do { const k = Math.min(room, by.length - off); const b = new Uint8Array(5 + k); b[0] = OP.REPLY; put16(b, 1, id); b[3] = seq++; b[4] = off + k >= by.length ? 1 : 0; b.set(by.subarray(off, off + k), 5); notify(b); off += k; } while (off < by.length); };
  const write = async (bytes) => {
    const p = new Uint8Array(bytes); nWrites++;
    if (p.length > mtu - 3) throw new Error('escritura mayor que MTU');
    if (p.length > 512) throw new Error("Value can't exceed 512 bytes.");
    const op = p[0], id = p[1] | (p[2] << 8), dv = new DataView(p.buffer);
    if (op === OP.DATA && dropEvery && nWrites % dropEvery === 0) { stats.drops++; return; }   // paquete perdido
    if (op === OP.BEGIN) { rx = { id, kind: p[3], total: dv.getUint32(4, true), crc: dv.getUint32(8, true), buf: new Uint8Array(dv.getUint32(4, true)), got: 0, last: 0 }; send(OP.READY, id, [(mtu - 10) & 255, (mtu - 10) >> 8]); }
    else if (op === OP.DATA) { const off = dv.getUint32(3, true); const k = p.length - 7; if (off !== rx.got) { progress(id, rx.got, 1); return; }
      rx.buf.set(p.subarray(7), off); rx.got += k; if (rx.got - rx.last >= PROTO.window || rx.got === rx.total) { rx.last = rx.got; progress(id, rx.got, 0); } }
    else if (op === OP.END) {
      if (rx.got !== rx.total) { send(OP.RESULT, id, [ST.BAD_LENGTH]); return; }
      let crc = crc32(rx.buf); if (corruptFirst && !corrupted) { corrupted = true; crc ^= 1; }
      if (crc !== rx.crc) { send(OP.RESULT, id, [ST.CRC_MISMATCH]); return; }
      stats.msgs++; stats.last = rx;
      const reply = rx.kind === 1 ? JSON.stringify({ echo: JSON.parse(new TextDecoder().decode(rx.buf)), mtu, config: { mode: 'TEXT' }, pad: 'x'.repeat(600) }) : JSON.stringify({ stored: 'ok', bytes: rx.total });
      parts(id, reply); send(OP.RESULT, id, [ST.OK]);
    }
  };
  return { tx, stats, rxChar: { properties: { writeWithoutResponse: true }, writeValueWithoutResponse: write, writeValueWithResponse: write } };
}
async function run(label, opts, fn) {
  const dev = makeDevice(opts); const L = new KimbaoLink(); L.rx = dev.rxChar; L.tx = dev.tx; L.useNR = true; L.fastWrites = true;
  dev.tx.addEventListener('characteristicvaluechanged', e => L._notify(new Uint8Array(e.target.value.buffer)));
  const logs = []; L.addEventListener('log', e => logs.push(e.detail.text));
  const t0 = Date.now(); const r = await fn(L, dev); console.log(`${label}: ${r} · ${Date.now() - t0} ms · pérdidas ${dev.stats.drops} · ${logs.filter(x => /Reintento/.test(x)).length} reintentos`);
}
const big = new Uint8Array(110000); for (let i = 0; i < big.length; i++) big[i] = (i * 7919) & 255;
await run('Comando pequeño MTU 23', { mtu: 23 }, async L => { const r = await L.command({ cmd: 'SET_MODE', mode: 'TEXT' }); return r.status === 0 && r.json.echo.mode === 'TEXT' && r.json.pad.length === 600 ? 'OK (respuesta de 600+ B reensamblada)' : 'FALLO'; });
await run('Recurso 110 KB MTU 185', { mtu: 185 }, async (L, d) => { const r = await L.upload('wardrobe.kimg', big); return r.status === 0 && crc32(d.stats.last.buf) === crc32(big) ? 'OK (bytes idénticos)' : 'FALLO'; });
await run('Recurso 110 KB con 1 de cada 37 paquetes perdidos', { mtu: 185, dropEvery: 37 }, async (L, d) => { const r = await L.upload('wardrobe.kimg', big); return r.status === 0 && crc32(d.stats.last.buf) === crc32(big) ? 'OK (huecos recuperados)' : 'FALLO ' + r.status; });
await run('CRC corrupto en el primer intento', { mtu: 185, corruptFirst: true }, async (L, d) => { const r = await L.command({ cmd: 'PING' }); return r.status === 0 ? 'OK (reintento automático)' : 'FALLO'; });
await run('Playlist de texto 6 KB MTU 247', { mtu: 247 }, async L => { const items = Array.from({ length: 30 }, (_, i) => ({ text: 'Frase número ' + i + ' ♥ con tildes áéíóú ñ', fg: '#ffffff', bg: '#e8409c', font: 'clasica', size: 3, effect: 'scroll', speed: 5, dur: 4000 })); const r = await L.command({ cmd: 'SET_TEXT', playlist: { loop: true, items } }); return r.status === 0 && r.json.echo.playlist.items[29].text.includes('ñ') ? 'OK (UTF-8 intacto)' : 'FALLO'; });
await run('Modo seguro (con confirmación) 110 KB', { mtu: 185 }, async (L, d) => { L.useNR = false; const r = await L.upload('anim_sewing.z', big); return r.status === 0 && crc32(d.stats.last.buf) === crc32(big) ? 'OK (bytes idénticos)' : 'FALLO'; });
await run('iPhone MTU 517 (límite de 512 B por escritura)', { mtu: 517 }, async (L, d) => { L.useNR = false; const r = await L.upload('anim_sewing.z', big); return r.status === 0 && crc32(d.stats.last.buf) === crc32(big) ? 'OK (paquetes ≤ 512 B, bytes idénticos)' : 'FALLO'; });
process.exit(0);
