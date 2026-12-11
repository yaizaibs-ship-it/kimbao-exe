// Instala en la LilyGO los recursos que el firmware no lleva dentro (así el firmware es solo texto):
// las animaciones originales (zlib) y la pantalla del armario. Se hace una vez; la placa los guarda.
import { app, toast, log, store } from './app.js';
import { encodeKIMG } from './core/krle.js';
import { PROTO } from './protocol_gen.js';

const ANIMS = [['anim_sewing.z', 'anim/sewing/anim.z', 'costura'], ['anim_computer.z', 'anim/computer/anim.z', 'ordenador']];
let busy = false;

export async function installResources({ force = false, onProgress } = {}) {
  if (busy || app.link.state !== 'connected') return false;
  busy = true;
  try {
    const have = app.link.status?.resources || {};
    const todo = ANIMS.filter(([name]) => force || !have[name]);
    for (let i = 0; i < todo.length; i++) {
      const [name, url, label] = todo[i];
      toast(`Instalando animación de ${label} en tu LilyGO… (${i + 1}/${todo.length})`, 60000);
      const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
      const r = await app.link.upload(name, bytes, p => onProgress?.(name, p));
      if (r.status !== PROTO.status.OK) { toast(`No se pudo instalar ${label}`); return false; }
    }
    if (force || !have['wardrobe.kimg']) {
      const { composeWardrobePx } = await import('./apps/wardrobe.js');
      const outfit = app.cfg.outfit && Object.keys(app.cfg.outfit).length ? app.cfg.outfit : null;
      const r = await app.link.upload('wardrobe.kimg', encodeKIMG(await composeWardrobePx(outfit), 320, 170), p => onProgress?.('wardrobe.kimg', p));
      if (r.status !== PROTO.status.OK) { toast('No se pudo instalar el armario'); return false; }
    }
    const st = await app.link.command({ cmd: 'GET_STATUS' });
    if (todo.length || force) toast('Animaciones instaladas en tu LilyGO ♥');
    return st.status === PROTO.status.OK;
  } catch (e) { log('Instalación: ' + e.message, 'err'); toast(e.message); return false; }
  finally { busy = false; }
}
