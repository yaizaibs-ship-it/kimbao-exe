"""Genera las fuentes pixel compartidas (web + firmware) desde fuentes libres:
 - 'clasica'  5x7  Adafruit GFX glcdfont (BSD)
 - 'bloque'   8x8  font8x8 de Daniel Hepper (dominio público)
 - 'mini'     3x5  TomThumb de Adafruit GFX (BSD)
y añade iconos pixel propios (♥ ★ ✦ ✿ 🎀 ♪ ☺ ☾).
Salida: webapp/js/fonts.js  y  firmware/src/fonts_data.h
Formato glifo: filas de arriba a abajo; bit 0 = píxel izquierdo.
"""
import re, json, os, sys
EXT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'fonts_src')
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPANISH='áéíóúÁÉÍÓÚñÑüÜ¡¿çÇàèòÀÈÒ'
FOLD={'á':'a','é':'e','í':'i','ó':'o','ú':'u','Á':'A','É':'E','Í':'I','Ó':'O','Ú':'U','ñ':'n','Ñ':'N','ü':'u','Ü':'U','¡':'!','¿':'?','ç':'c','Ç':'C','à':'a','è':'e','ò':'o','À':'A','È':'E','Ò':'O'}
def nums(txt):
    txt=re.sub(r'/\*.*?\*/','',txt,flags=re.S); txt=re.sub(r'//[^\n]*','',txt)
    return [int(x,16) for x in re.findall(r'0x([0-9A-Fa-f]{2})',txt)]

# --- clasica: glcdfont 5 columnas por carácter, bit0 = fila superior, CP437
g=nums(open(f'{EXT}/glcdfont.c').read().split('{',1)[1])
CP437={'á':0xA0,'é':0x82,'í':0xA1,'ó':0xA2,'ú':0xA3,'ñ':0xA4,'Ñ':0xA5,'ü':0x81,'Ü':0x9A,'¡':0xAD,'¿':0xA8,'É':0x90,'ç':0x87,'Ç':0x80,'à':0x85,'è':0x8A,'ò':0x95}
def glcd(code):
    cols=g[code*5:code*5+5]; rows=[]
    for y in range(8): rows.append(sum(((cols[x]>>y)&1)<<x for x in range(5)))
    return rows
clasica={}
for c in range(32,127): clasica[c]=(5,6,glcd(c))
for ch in SPANISH:
    if ch in CP437: clasica[ord(ch)]=(5,6,glcd(CP437[ch]))
# --- bloque: font8x8 filas, bit0 = izquierda
b=nums(open(f'{EXT}/font8x8_basic.h').read().split('{',1)[1]); bl=nums(open(f'{EXT}/font8x8_ext_latin.h').read().split('{',1)[1])
bloque={}
for c in range(32,127): bloque[c]=(8,8,b[c*8:c*8+8])
for ch in SPANISH:
    o=ord(ch)
    if 0xA0<=o<=0xFF: bloque[o]=(8,8,bl[(o-0xA0)*8:(o-0xA0)*8+8])
# --- mini: TomThumb GFXfont
t=open(f'{EXT}/TomThumb.h').read()
bm=nums(t.split('TomThumbBitmaps[]',1)[1].split('};',1)[0])
gl=re.findall(r'\{\s*(\d+),\s*(\d+),\s*(\d+),\s*(\d+),\s*(-?\d+),\s*(-?\d+)\s*\}',t.split('TomThumbGlyphs[]',1)[1].split('};',1)[0])
mini={}; H=6; BASE=5
for i,(off,w,h,adv,xo,yo) in enumerate(gl):
    c=0x20+i
    if c>126: break
    off,w,h,adv,xo,yo=map(int,(off,w,h,adv,xo,yo))
    rows=[0]*H; bit=0
    for yy in range(h):
        for xx in range(w):
            byte=bm[off+(bit>>3)]; on=(byte>>(7-(bit&7)))&1; bit+=1
            Y=BASE+yo+yy; X=max(0,xo)+xx
            if on and 0<=Y<H: rows[Y]|=1<<X
    mini[c]=(max(1,w+max(0,xo)),adv,rows)
# --- iconos propios
ICONS={
 0x2665:[".XX.XX.","XXXXXXX","XXXXXXX",".XXXXX.","..XXX..","...X..."],               # ♥
 0x2605:["...X...","..XXX..","XXXXXXX",".XXXXX.","..X.X..",".X...X."],               # ★
 0x2726:["...X...","...X...",".XXXXX.","...X...","...X...","......."],               # ✦
 0x273F:["..X.X..",".XXXXX.","XX.X.XX",".XXXXX.","..X.X..","...X...","..XXX.."],                         # ✿
 0x1F380:["XX...XX","X.X.X.X","X..X..X","X.X.X.X","XX.X.XX","..X.X..",".X...X."],      # 🎀
 0x266A:["...XX..","...X.X.","...X...","...X...",".XXX...","XXXX...",".XX...."],      # ♪
 0x263A:[".XXXXX.","X.....X","X.X.X.X","X.....X","X.XXX.X","X.....X",".XXXXX."],      # ☺
 0x263E:["..XXX..",".XX....","XX.....","XX.....","XX.....",".XX....","..XXX.."],      # ☾
}
def icon_rows(pat,H):
    pat=[r.replace('O','.') for r in pat]
    w=max(len(r) for r in pat); rows=[0]*H; top=max(0,(H-len(pat))//2) if H>=len(pat) else 0
    pat=pat[:H]
    for y,r in enumerate(pat):
        rows[top+y]=sum((1<<x) for x,ch in enumerate(r) if ch=='X')
    return w,rows
def small_icon(pat):
    # 5x5 para 'mini': muestreo a la mitad aprox.
    W=len(pat[0]); Hh=len(pat); out=[]
    for y in range(5):
        sy=round(y*(Hh-1)/4); row=''
        for x in range(5):
            sx=round(x*(W-1)/4); row+=pat[sy][sx] if sx<len(pat[sy]) else '.'
        out.append(row)
    return out
for cp,pat in ICONS.items():
    w,r=icon_rows(pat,8); clasica[cp]=(w,w+1,r)
    w,r=icon_rows(pat,8); bloque[cp]=(w,8,r)
    w,r=icon_rows(small_icon(pat),6); mini[cp]=(w,w+1,r)
for f in (clasica,bloque,mini):
    for ch,base in FOLD.items():
        if ord(ch) not in f: f[ord(ch)]=f[ord(base)]
FONTS=[('clasica','Clásica 5×7',8,clasica),('bloque','Bloque 8×8',8,bloque),('mini','Mini 3×5',6,mini)]
# --- JS
js={'icons':{chr(k):k for k in ICONS},'fonts':[]}
for fid,label,h,f in FONTS:
    js['fonts'].append({'id':fid,'label':label,'h':h,'glyphs':{str(cp):[w,adv,rows] for cp,(w,adv,rows) in sorted(f.items())}})
os.makedirs(f'{ROOT}/webapp/js',exist_ok=True)
open(f'{ROOT}/webapp/js/fonts.js','w').write('// GENERADO por tools/gen_fonts.py — no editar\nexport const FONT_DATA='+json.dumps(js,ensure_ascii=False,separators=(',',':'))+';\n')
# --- C header
L=['// GENERADO por tools/gen_fonts.py — no editar','#pragma once','#include <stdint.h>',
   'struct KGlyph { uint32_t cp; uint8_t w, adv; uint16_t off; };',
   'struct KFont { const char* id; uint8_t h; uint16_t count; const KGlyph* glyphs; const uint8_t* rows; };']
for fid,label,h,f in FONTS:
    items=sorted(f.items()); rows=[]; gs=[]
    for cp,(w,adv,r) in items:
        gs.append(f'{{0x{cp:X},{w},{adv},{len(rows)}}}'); rows+=r
    L.append(f'static const uint8_t FONT_{fid.upper()}_ROWS[] = {{{",".join(map(str,rows))}}};')
    L.append(f'static const KGlyph FONT_{fid.upper()}_GLYPHS[] = {{{",".join(gs)}}};')
L.append('static const KFont KFONTS[] = {'+','.join(f'{{"{fid}",{h},{len(f)},FONT_{fid.upper()}_GLYPHS,FONT_{fid.upper()}_ROWS}}' for fid,label,h,f in FONTS)+'};')
L.append(f'static const uint8_t KFONT_COUNT = {len(FONTS)};')
os.makedirs(f'{ROOT}/firmware/src',exist_ok=True)
open(f'{ROOT}/firmware/src/fonts_data.h','w').write('\n'.join(L)+'\n')
print({fid:len(f) for fid,_,_,f in FONTS})
