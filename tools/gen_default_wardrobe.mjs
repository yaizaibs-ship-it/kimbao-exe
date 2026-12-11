// Genera firmware/data_embed/wardrobe_default.kimg con el mismo código que usa la web app.
// Uso: python3 tools/dump_sprites.py && node tools/gen_default_wardrobe.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { FB } = await import(R + '/webapp/js/core/kfb.js');
const { renderWardrobe, outfitLayers } = await import(R + '/webapp/js/core/scene.js');
const { encodeKIMG, decodeKIMG, crc32 } = await import(R + '/webapp/js/core/krle.js');
const manifest = JSON.parse(fs.readFileSync(R + '/webapp/catalog/manifest.json'));
const sprites = JSON.parse(fs.readFileSync(R + '/tools/cache/sprites.json'));
const outfit = manifest.default_outfit;
const layers = outfitLayers(manifest, outfit).map(l => ({ ...sprites[l.key], rgba: Buffer.from(sprites[l.key].b64, 'base64') }));
const labels = outfitLayers(manifest, outfit).filter(l => l.item).map(l => l.item.label);
const fb = new FB(); renderWardrobe(fb, manifest, layers, labels);
const kimg = encodeKIMG(fb.px, 320, 170);
const back = decodeKIMG(kimg); for (let i = 0; i < fb.px.length; i++) if (back.px[i] !== fb.px[i]) throw new Error('roundtrip ' + i);
fs.writeFileSync(R + '/firmware/data_embed/wardrobe_default.kimg', kimg);
fs.writeFileSync(R + '/tools/cache/wardrobe_default.rgb565', Buffer.from(fb.px.buffer));
console.log('wardrobe_default.kimg', kimg.length, 'bytes (raw 108800), crc', crc32(kimg).toString(16));
