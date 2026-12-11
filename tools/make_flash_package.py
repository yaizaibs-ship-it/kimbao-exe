"""Crea firmware/flash_package/ con el mismo formato que tu firmware de Schematik
(bootloader, particiones, boot_app0, firmware + FLASH-OFFSETS.txt) y además una imagen
única kimbao_full_0x0.bin para flasheadores web que piden un solo archivo en 0x0."""
import os, shutil, subprocess, glob, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = f'{R}/firmware/.pio/build/tdisplay-s3'; O = f'{R}/firmware/flash_package'
os.makedirs(O, exist_ok=True)
boot_app0 = glob.glob(os.path.expanduser('~/.platformio/packages/framework-arduinoespressif32/tools/partitions/boot_app0.bin'))[0]
for src, dst in [(f'{B}/bootloader.bin', 'bootloader.bin'), (f'{B}/partitions.bin', 'partitions.bin'), (boot_app0, 'boot_app0.bin'), (f'{B}/firmware.bin', 'firmware.bin')]:
    shutil.copy(src, f'{O}/{dst}')
open(f'{O}/FLASH-OFFSETS.txt', 'w').write('Flash each file at its offset, e.g. with esptool:\n\n0x0  bootloader.bin\n0x8000  partitions.bin\n0xe000  boot_app0.bin\n0x10000  firmware.bin\n\n'
  'O bien un solo archivo: kimbao_full_0x0.bin en 0x0\n\n'
  'esptool --chip esp32s3 --baud 921600 write-flash 0x0 bootloader.bin 0x8000 partitions.bin 0xe000 boot_app0.bin 0x10000 firmware.bin\n')
import importlib.util
penv = os.path.expanduser('~/.platformio/penv/bin/python')
cmd = [sys.executable, '-m', 'esptool'] if importlib.util.find_spec('esptool') else [penv, '-m', 'esptool']
subprocess.run(cmd + ['--chip', 'esp32s3', 'merge-bin', '-o', f'{O}/kimbao_full_0x0.bin', '--flash-mode', 'keep', '--flash-size', 'keep',
                      '0x0', f'{O}/bootloader.bin', '0x8000', f'{O}/partitions.bin', '0xe000', f'{O}/boot_app0.bin', '0x10000', f'{O}/firmware.bin'], check=True)
print('\n'.join(sorted(os.listdir(O))))
