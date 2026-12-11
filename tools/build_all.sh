#!/usr/bin/env bash
# Regenera todos los recursos compartidos y compila el firmware.
#   bash tools/build_all.sh            (recursos + firmware + paquete de flasheo)
# Requisitos: Python 3 con Pillow, Node 18+, PlatformIO (pip install platformio)
set -euo pipefail
cd "$(dirname "$0")/.."
python3 tools/gen_protocol.py                 # shared/protocol.json -> web + firmware
python3 tools/gen_fonts.py tools/fonts_src    # fuentes pixel compartidas
python3 tools/gen_anims.py tools/creative_original.gif tools/sewing_original.gif   # animaciones originales
python3 tools/dump_sprites.py                 # catálogo -> caché para node
node tools/gen_default_wardrobe.mjs           # pantalla de armario por defecto (mismo código que la web)
(cd firmware && pio run)
python3 tools/make_flash_package.py
echo "Listo: firmware/flash_package/"
