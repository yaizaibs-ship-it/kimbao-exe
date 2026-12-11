// Envía a la LilyGO la pantalla del armario si aún no la tiene (~16 KB). Las animaciones van en el firmware.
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
    const todo = [];   // las animaciones ya van dentro del firmware: no se envían por Bluetooth
    const st = await app.link.command({ cmd: 'GET_STATUS' });
    if (ok && (todo.length || force)) toast('Todo instalado en tu LilyGO ♥');
    return ok && st.status === PROTO.status.OK;
  } catch (e) { log('Instalación: ' + e.message, 'err'); toast(e.message); return false; }
  finally { busy = false; }
}
