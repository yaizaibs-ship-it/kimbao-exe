"""Convierte las animaciones originales (GIF 320x170) en:
  webapp/anim/<id>/anim.z             fotogramas únicos RGB565 LE comprimidos con zlib; la web los instala en la placa por BLE
  firmware/src/anim_meta.h            secuencia, duraciones y fotograma de parpadeo
  webapp/anim/<id>/fN.png + anim.json la misma secuencia para la previsualización web
La secuencia original se respeta; el fotograma de parpadeo (140 ms) se extrae y el firmware
lo inserta cada 5-8 s (configurable) justo después de su fotograma "anfitrión", como en el GIF.
"""
import sys, os, json, hashlib
from PIL import Image
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T=os.path.dirname(os.path.abspath(__file__))
SRC={'computer':sys.argv[1] if len(sys.argv)>2 else f'{T}/creative_original.gif',
     'sewing':sys.argv[2] if len(sys.argv)>2 else f'{T}/sewing_original.gif'}
meta={}
for aid,path in SRC.items():
    im=Image.open(path); assert im.size==(320,170), im.size
    frames=[];durs=[]
    for i in range(im.n_frames):
        im.seek(i); frames.append(im.convert('RGB')); durs.append(im.info.get('duration',100))
    hs=[hashlib.md5(f.tobytes()).hexdigest() for f in frames]
    # parpadeo = fotograma más corto que aparece una sola vez
    bi=min(range(len(frames)),key=lambda i:(durs[i],hs.count(hs[i])))
    host=hs[bi-1]
    seq=[i for i in range(len(frames)) if i!=bi and not (i==bi+1 and hs[i]==host)]
    uniq=[];index={}
    for i in seq+[bi]:
        if hs[i] not in index: index[hs[i]]=len(uniq); uniq.append(i)
    raw=bytearray()
    os.makedirs(f'{ROOT}/webapp/anim/{aid}',exist_ok=True)
    for k,i in enumerate(uniq):
        f=frames[i]; f.save(f'{ROOT}/webapp/anim/{aid}/f{k}.png')
        for r,g,b in f.get_flattened_data() if hasattr(f,'get_flattened_data') else f.getdata():
            v=((r>>3)<<11)|((g>>2)<<5)|(b>>3); raw+=bytes((v&255,v>>8))
    import zlib
    open(f'{ROOT}/webapp/anim/{aid}/anim.z','wb').write(zlib.compress(bytes(raw),9))   # se instala en la placa por BLE
    meta[aid]={'frames':len(uniq),'seq':[index[hs[i]] for i in seq],'dur':[durs[i] for i in seq],
               'blink':index[hs[bi]],'blinkDur':durs[bi],'blinkHost':index[host]}
    json.dump(meta[aid],open(f'{ROOT}/webapp/anim/{aid}/anim.json','w'))
    print(aid,meta[aid])
L=['// GENERADO por tools/gen_anims.py — no editar','#pragma once','#include <stdint.h>',
   'struct KAnimMeta { uint8_t frames; uint8_t seqLen; const uint8_t* seq; const uint16_t* dur; uint8_t blink; uint16_t blinkDur; uint8_t blinkHost; };']
for aid,m in meta.items():
    L.append(f'static const uint8_t ANIM_{aid.upper()}_SEQ[]={{{",".join(map(str,m["seq"]))}}};')
    L.append(f'static const uint16_t ANIM_{aid.upper()}_DUR[]={{{",".join(map(str,m["dur"]))}}};')
    L.append(f'static const KAnimMeta ANIM_{aid.upper()}_META={{{m["frames"]},{len(m["seq"])},ANIM_{aid.upper()}_SEQ,ANIM_{aid.upper()}_DUR,{m["blink"]},{m["blinkDur"]},{m["blinkHost"]}}};')
open(f'{ROOT}/firmware/src/anim_meta.h','w').write('\n'.join(L)+'\n')
