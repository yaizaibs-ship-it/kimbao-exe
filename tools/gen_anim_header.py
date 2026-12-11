"""webapp/anim/*/anim.z -> firmware/include/anim_<id>.h (animaciones dentro del firmware, en texto).
Un archivo por animación, cada uno < 1 MiB (límite de Schematik)."""
import os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.makedirs(f'{R}/firmware/include', exist_ok=True)
for aid in ['sewing', 'computer']:
    d = open(f'{R}/webapp/anim/{aid}/anim.z', 'rb').read()
    rows = [','.join(str(b) for b in d[i:i + 40]) for i in range(0, len(d), 40)]
    t = (f'// GENERADO por tools/gen_anim_header.py — animación {aid} original (RGB565 LE, zlib). No editar.\n#pragma once\n#include <stdint.h>\n#include <stddef.h>\n'
         f'static const uint8_t ANIM_{aid.upper()}_Z[{len(d)}] = {{\n' + ',\n'.join(rows) + f'\n}};\nstatic const size_t ANIM_{aid.upper()}_Z_LEN = {len(d)};\n')
    p = f'{R}/firmware/include/anim_{aid}.h'; open(p, 'w').write(t)
    assert os.path.getsize(p) < 1024 * 1024, p
    print(p, os.path.getsize(p))
p = f'{R}/firmware/include/anim_data.h'
if os.path.exists(p): os.remove(p)
