#!/usr/bin/env python3
"""Conversor de imágenes a RGB565 para KIMBAO.exe / LILYGO T-Display S3 (sin suavizado).

Ejemplos:
  python3 tools/kimbao_convert.py foto.png                       -> foto.kimg (320x170, encajada)
  python3 tools/kimbao_convert.py foto.png --format h --name logo -> logo.h (array C uint16_t)
  python3 tools/kimbao_convert.py prenda.png --size 96x144 --format bin
  python3 tools/kimbao_convert.py fondo.png --fit cover --bg "#f9cce9" -o fondo.kimg

Formatos: kimg (RGB565 + PackBits 16 bits, el que entiende el firmware), bin (RGB565 crudo
little-endian) y h (cabecera C). El escalado es siempre por vecino más cercano y con factor
entero cuando la imagen cabe, para no deformar el pixel art.
"""
import argparse, math, struct, sys, zlib
from PIL import Image

def to565(r, g, b): return ((r & 0xF8) << 8) | ((g & 0xFC) << 3) | (b >> 3)

def encode_kimg(px, w, h):
    out = bytearray(b'KIMG' + bytes((1, 0)) + struct.pack('<HHH', w, h, 0)); i, n = 0, len(px)
    while i < n:
        run = 1
        while i + run < n and run < 128 and px[i + run] == px[i]: run += 1
        if run >= 3: out.append(0x80 | (run - 1)); out += struct.pack('<H', px[i]); i += run; continue
        start, lit = i, 0
        while i < n and lit < 128:
            if i + 2 < n and px[i] == px[i + 1] == px[i + 2]: break
            i += 1; lit += 1
        out.append(lit - 1); out += b''.join(struct.pack('<H', v) for v in px[start:start + lit])
    return bytes(out)

def decode_kimg(b):
    assert b[:4] == b'KIMG', 'no es KIMG'
    w, h = struct.unpack_from('<HH', b, 6); px, p = [], 12
    while len(px) < w * h:
        c = b[p]; p += 1
        if c & 0x80: v = struct.unpack_from('<H', b, p)[0]; p += 2; px += [v] * ((c & 0x7F) + 1)
        else: k = c + 1; px += list(struct.unpack_from('<%dH' % k, b, p)); p += 2 * k
    return w, h, px

def convert(img, w, h, fit='fit', bg='#000000'):
    img = img.convert('RGBA'); canvas = Image.new('RGBA', (w, h), bg)
    if fit == 'fit':
        k = min(w / img.width, h / img.height)
        k = int(k) if k >= 1 else 1 / math.ceil(1 / k)       # factor entero: sin deformar
    elif fit == 'cover': k = max(w / img.width, h / img.height)
    else: k = 1
    dw, dh = max(1, round(img.width * k)), max(1, round(img.height * k))
    im = img.resize((dw, dh), Image.NEAREST)
    ox, oy = (w - dw) // 2, (h - dh) // 2
    if ox < 0 or oy < 0: im = im.crop((max(0, -ox), max(0, -oy), max(0, -ox) + min(w, dw), max(0, -oy) + min(h, dh))); ox, oy = max(0, ox), max(0, oy)
    canvas.alpha_composite(im, (ox, oy))
    return [to565(r, g, b) for r, g, b, a in (canvas.get_flattened_data() if hasattr(canvas, "get_flattened_data") else canvas.getdata())]

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('input'); ap.add_argument('-o', '--output')
    ap.add_argument('--size', default='320x170'); ap.add_argument('--fit', choices=['fit', 'cover', 'none'], default='fit')
    ap.add_argument('--bg', default='#000000'); ap.add_argument('--format', choices=['kimg', 'bin', 'h'], default='kimg')
    ap.add_argument('--name', help='nombre del array C (formato h)')
    a = ap.parse_args()
    w, h = map(int, a.size.lower().split('x'))
    px = convert(Image.open(a.input), w, h, a.fit, a.bg)
    out = a.output or a.input.rsplit('.', 1)[0] + '.' + a.format
    if a.format == 'kimg':
        data = encode_kimg(px, w, h); assert decode_kimg(data)[2] == px; open(out, 'wb').write(data)
        print(f'{out}: {w}x{h}, {len(data)} bytes (crudo {w*h*2}), crc32 {zlib.crc32(data):08x}')
    elif a.format == 'bin':
        open(out, 'wb').write(struct.pack('<%dH' % len(px), *px)); print(f'{out}: {w*h*2} bytes RGB565 LE')
    else:
        name = a.name or out.rsplit('/', 1)[-1].rsplit('.', 1)[0].replace('-', '_')
        rows = [','.join('0x%04X' % v for v in px[i:i + 16]) for i in range(0, len(px), 16)]
        open(out, 'w').write(f'// {name}: {w}x{h} RGB565\n#pragma once\n#include <stdint.h>\nconst uint16_t {name}_w = {w}, {name}_h = {h};\nconst uint16_t {name}[{w*h}] = {{\n' + ',\n'.join(rows) + '\n};\n')
        print(f'{out}: array {name}[{w*h}]')

if __name__ == '__main__': main()
