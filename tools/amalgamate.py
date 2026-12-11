"""Une todo el firmware en un único firmware_schematik/src/main.cpp (solo texto) para pegarlo
en Schematik u otro editor que trabaje con un solo archivo. Mismo código, sin cambios."""
import os, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = f'{R}/firmware/src'
ORDER = ['protocol_gen.h', 'fonts_data.h', 'anim_meta.h', 'krle.h', 'board.h', 'textfx.h', 'textfx.cpp',
         'store.h', 'store.cpp', 'link.h', 'link.cpp', 'main.cpp']
out = ['// KIMBAO.exe — firmware para LILYGO T-Display S3 en UN SOLO ARCHIVO (generado por tools/amalgamate.py).',
       '// Código idéntico a firmware/src/. No editar a mano: edita firmware/src y vuelve a generar.',
       '// Librerías: LovyanGFX 1.3.1 · NimBLE-Arduino 2.3.9 · ArduinoJson 7.4.3', '']
for f in ORDER:
    t = open(f'{S}/{f}', encoding='utf-8').read()
    t = re.sub(r'^\s*#pragma once\s*$', '', t, flags=re.M)
    t = re.sub(r'^\s*#include\s+"[^"]+\.h"\s*$', '', t, flags=re.M)
    out.append(f'// ================= {f} =================\n{t.strip()}\n')
os.makedirs(f'{R}/firmware_schematik/src', exist_ok=True)
open(f'{R}/firmware_schematik/src/main.cpp', 'w', encoding='utf-8').write('\n'.join(out))
open(f'{R}/firmware_schematik/platformio.ini', 'w').write(open(f'{R}/firmware/platformio.ini').read())
import shutil; os.makedirs(f'{R}/firmware_schematik/include', exist_ok=True)
[shutil.copy(f'{R}/firmware/include/anim_{a}.h', f'{R}/firmware_schematik/include/anim_{a}.h') for a in ('sewing', 'computer')]
print('firmware_schematik/src/main.cpp', os.path.getsize(f'{R}/firmware_schematik/src/main.cpp'), 'bytes')
