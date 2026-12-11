// KIMG v1 — imagen RGB565 comprimida por tramos (PackBits de 16 bits). Idéntico a firmware/src/krle.h
//  cabecera (12 bytes): 'K''I''M''G' | ver u8=1 | flags u8=0 | w u16 | h u16 | reservado u16
//  datos: ctrl u8; ctrl&0x80 → repetición de (ctrl&0x7F)+1 píxeles con el u16 siguiente,
//                  si no → (ctrl+1) píxeles literales u16. Todo little-endian.
export function encodeKIMG(px, w, h) {
  const out = []; const push16 = v => out.push(v & 255, v >> 8);
  out.push(75, 73, 77, 71, 1, 0); push16(w); push16(h); push16(0);
  const n = w * h; let i = 0;
  while (i < n) {
    let run = 1;
    while (i + run < n && run < 128 && px[i + run] === px[i]) run++;
    if (run >= 3) { out.push(0x80 | (run - 1)); push16(px[i]); i += run; continue; }
    let lit = 0; const start = i;
    while (i < n && lit < 128) {
      if (i + 2 < n && px[i] === px[i + 1] && px[i] === px[i + 2]) break;
      i++; lit++;
    }
    out.push(lit - 1); for (let k = start; k < start + lit; k++) push16(px[k]);
  }
  return new Uint8Array(out);
}

export function decodeKIMG(bytes) {
  if (bytes[0] !== 75 || bytes[1] !== 73 || bytes[2] !== 77 || bytes[3] !== 71) throw new Error('No es KIMG');
  const w = bytes[6] | (bytes[7] << 8), h = bytes[8] | (bytes[9] << 8);
  const px = new Uint16Array(w * h); let p = 12, o = 0;
  while (o < px.length && p < bytes.length) {
    const c = bytes[p++];
    if (c & 0x80) { const v = bytes[p] | (bytes[p + 1] << 8); p += 2; const n = (c & 0x7F) + 1; px.fill(v, o, o + n); o += n; }
    else { const n = c + 1; for (let k = 0; k < n; k++, p += 2) px[o++] = bytes[p] | (bytes[p + 1] << 8); }
  }
  if (o !== px.length) throw new Error('KIMG truncado');
  return { w, h, px };
}

// CRC-32 IEEE 802.3 (mismo que zlib), verificado en ambos extremos
const T = new Uint32Array(256);
for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
export function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = T[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
