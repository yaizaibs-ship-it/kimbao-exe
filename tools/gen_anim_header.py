"""webapp/anim/*/anim.z -> firmware/include/anim_data.h (animaciones dentro del firmware, en texto)."""
import os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
L = ['// GENERADO por tools/gen_anim_header.py — animaciones originales (RGB565 LE, zlib). No editar.', '#pragma once', '#include <stdint.h>', '#include <stddef.h>']
for aid in ['sewing', 'computer']:
    d = open(f'{R}/webapp/anim/{aid}/anim.z', 'rb').read()
    rows = [','.join('0x%02X' % b for b in d[i:i + 32]) for i in range(0, len(d), 32)]
    L.append(f'static const uint8_t ANIM_{aid.upper()}_Z[{len(d)}] = {{\n' + ',\n'.join(rows) + '\n};')
    L.append(f'static const size_t ANIM_{aid.upper()}_Z_LEN = {len(d)};')
os.makedirs(f'{R}/firmware/include', exist_ok=True)
open(f'{R}/firmware/include/anim_data.h', 'w').write('\n'.join(L) + '\n')
print('anim_data.h', os.path.getsize(f'{R}/firmware/include/anim_data.h'), 'bytes')
