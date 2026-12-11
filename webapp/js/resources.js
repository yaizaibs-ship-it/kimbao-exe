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
    let ok = true;
    // 1) primero la pantalla del armario: es pequeña (~16 KB) y se ve enseguida
    if (force || !have['wardrobe.kimg']) {
      const { composeWardrobePx } = await import('./apps/wardrobe.js');
      const outfit = app.cfg.outfit && Object.keys(app.cfg.outfit).length ? app.cfg.outfit : null;
      toast('Enviando tu muñeca a la LilyGO…', 20000);
      const r = await app.link.upload('wardrobe.kimg', encodeKIMG(await composeWardrobePx(outfit), 320, 170), p => onProgress?.('wardrobe.kimg', p));
      if (r.status !== PROTO.status.OK) { toast('No se pudo enviar el armario'); ok = false; }
      else await app.link.command({ cmd: 'SET_MODE', mode: app.cfg.mode || 'WARDROBE' });
    }
    // 2) después las animaciones originales (~140–180 KB cada una; solo la primera vez)
    const todo = ANIMS.filter(([name]) => force || !have[name]);
    for (let i = 0; i < todo.length; i++) {
      const [name, url, label] = todo[i];
      toast(`Instalando la animación de ${label} (${i + 1}/${todo.length}). Puede tardar un minuto; deja la app abierta.`, 90000);
      const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
      const r = await app.link.upload(name, bytes, p => onProgress?.(name, p));
      if (r.status !== PROTO.status.OK) { toast(`No se pudo instalar ${label}`); ok = false; }
    }
    const st = await app.link.command({ cmd: 'GET_STATUS' });
    if (ok && (todo.length || force)) toast('Todo instalado en tu LilyGO ♥');
    return ok && st.status === PROTO.status.OK;
  } catch (e) { log('Instalación: ' + e.message, 'err'); toast(e.message); return false; }
  finally { busy = false; }
}
