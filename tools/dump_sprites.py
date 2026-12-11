"""Vuelca los sprites del catálogo a tools/cache/sprites.json para que node pueda componer
la pantalla del armario por defecto con el mismo código JavaScript que usa la web app."""
import json, base64, os
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
m = json.load(open(f'{R}/webapp/catalog/manifest.json'))
out = {}
for f in [m['base']] + [i['file'] for i in m['items']]:
    im = Image.open(f'{R}/webapp/catalog/{f}').convert('RGBA')
    out[f] = {'w': im.width, 'h': im.height, 'b64': base64.b64encode(im.tobytes()).decode()}
os.makedirs(f'{R}/tools/cache', exist_ok=True)
json.dump(out, open(f'{R}/tools/cache/sprites.json', 'w'))
print(len(out), 'sprites')
