// Bluetooth — buscar, conectar, desconectar, reconectar, estado real, registro y modo demo
import { app, store, toast, log, onDevice, connectFlow, syncFromStatus, setStatusbar, WEBAPP_VERSION } from '../app.js';
import { detectBluetooth } from '../ble.js';
import { PROTO } from '../protocol_gen.js';

export class BluetoothApp {
  constructor(el) {
    this.el = el;
    el.innerHTML = `
      <fieldset><legend>Mi LilyGO</legend>
        <dl class="kv st"></dl>
        <div class="row-btns">
          <button class="xp-btn primary" data-a="scan">Buscar dispositivo</button>
          <button class="xp-btn" data-a="reconnect">Reconectar</button>
          <button class="xp-btn" data-a="disconnect">Desconectar</button>
          <button class="xp-btn" data-a="status">Recuperar configuración</button>
          <button class="xp-btn" data-a="ping">Probar (PING)</button>
          <button class="xp-btn" data-a="install">Reinstalar animaciones</button>
        </div>
        <label class="row"><input type="checkbox" class="rec"> <span>Reconexión automática</span></label>
        <label class="row"><input type="checkbox" class="fast"> <span>Transferencia rápida (experimental; si falla, desactívala)</span></label>
      </fieldset>
      <fieldset><legend>Compatibilidad de este navegador</legend><dl class="kv compat"></dl></fieldset>
      <fieldset><legend>Registro (confirmaciones reales de la placa)</legend><div class="log sunken" aria-live="polite"></div>
        <div class="row-btns"><button class="xp-btn small" data-a="copylog">Copiar registro</button></div></fieldset>
      <fieldset><legend>Modo demo</legend>
        <p class="hint">Para probar la interfaz sin la placa. Nada se envía y no se inventan confirmaciones: solo cambia la vista previa.</p>
        <label class="row"><input type="checkbox" class="demo"> <span>Activar modo demo</span></label>
      </fieldset>`;
    el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => this.action(b.dataset.a));
    el.querySelector('.rec').checked = app.link.autoReconnect;
    el.querySelector('.rec').onchange = e => { app.link.autoReconnect = e.target.checked; store.set('autoReconnect', e.target.checked); };
    el.querySelector('.fast').checked = app.link.fastWrites;
    el.querySelector('.fast').onchange = e => { app.link.fastWrites = e.target.checked; store.set('fastWrites', e.target.checked); toast('Se aplica al volver a conectar'); };
    el.querySelector('.demo').checked = app.demo;
    el.querySelector('.demo').onchange = e => { app.demo = e.target.checked; store.set('demo', app.demo); app.link.dispatchEvent(new CustomEvent('state', { detail: { state: app.link.state } })); toast(app.demo ? 'Modo demo activado' : 'Modo demo desactivado'); };
    this.onLog = () => this.renderLog(); this.onState = () => this.renderStatus();
    document.addEventListener('kimbao-log', this.onLog); app.link.addEventListener('state', this.onState); document.addEventListener('kimbao-status', this.onState);
    this.renderLog(); this.renderStatus(); this.renderCompat();
  }
  destroy() { document.removeEventListener('kimbao-log', this.onLog); app.link.removeEventListener('state', this.onState); document.removeEventListener('kimbao-status', this.onState); }
  renderStatus() {
    const s = app.link.status; const c = app.link.state === 'connected';
    const rows = [['Estado', { connected: 'Conectada ♥', connecting: 'Conectando…', handshake: 'Verificando…', reconnecting: 'Reconectando…', disconnected: 'Desconectada' }[app.link.state]],
      ['Nombre', app.link.device?.name || PROTO.name], ['Firmware', s?.fw || '—'], ['Protocolo', s ? `v${s.proto} · MTU ${s.mtu}` : '—'],
      ['Batería', s?.battery_mV ? `${(s.battery_mV / 1000).toFixed(2)} V${s.battery_mV > 4400 ? ' (USB)' : ''}` : '—'],
      ['Memoria', s ? `${Math.round(s.fsUsed / 1024)} / ${Math.round(s.fsTotal / 1024)} KB` : '—'], ['Mostrando', s?.showing || '—'], ['Animaciones', s?.resources ? (s.resources['anim_sewing.z'] && s.resources['anim_computer.z'] ? 'Instaladas ✓' : 'Faltan (se instalan al conectar)') : '—'], ['Encendida', s ? `${Math.floor(s.uptime_s / 60)} min` : '—']];
    this.el.querySelector('.st').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
    setStatusbar(this.el, c ? 'Conectada' : 'Sin conexión', s?.fw ? 'fw ' + s.fw : '');
  }
  async renderCompat() {
    const b = app.bt || await detectBluetooth();
    const rows = [['HTTPS', b.secure ? 'Sí ✓' : 'No ✗ (necesario)'], ['Web Bluetooth', b.source || 'No disponible'], ['iPhone/iPad', b.ios ? 'Sí' : 'No'],
      ['Escritura', app.link.state === 'connected' ? (app.link.useNR ? 'Rápida (sin respuesta)' : 'Con confirmación (segura)') + (app.link.canNR ? '' : ' · el navegador no admite la rápida') : 'Se comprueba al conectar'], ['Versión web', WEBAPP_VERSION]];
    if (b.ios && !b.source) rows.push(['Qué hacer', 'Instala «beacio» (App Store), actívala en Safari: aA → Gestionar extensiones → Permitir en todos los sitios']);
    if (b.bridgeError) rows.push(['Puente beacio', 'No cargó: ' + b.bridgeError]);
    this.el.querySelector('.compat').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  }
  renderLog() {
    const box = this.el.querySelector('.log');
    box.innerHTML = app.logLines.slice(-120).map(l => `<div class="${l.kind}">[${l.t.toLocaleTimeString('es-ES')}] ${l.text.replace(/</g, '&lt;')}</div>`).join('');
    box.scrollTop = box.scrollHeight;
  }
  async action(a) {
    if (a === 'scan') { if (app.link.state === 'connected') { toast('Ya está conectada'); return; } await connectFlow(); this.renderCompat(); }
    if (a === 'disconnect') { if (app.link.state === 'connected') app.link.disconnect(); else toast('No hay ninguna placa conectada'); }
    if (a === 'reconnect') { try { await app.link.reconnect(); } catch (e) { toast(e.message); log(e.message, 'err'); } }
    if (a === 'status') { const r = await onDevice('Recuperar configuración', () => app.link.command({ cmd: 'GET_STATUS' })); if (r.ok) toast('Configuración recuperada'); }
    if (a === 'copylog') {
      const t = `KIMBAO.exe web ${WEBAPP_VERSION} · ${navigator.userAgent}\n` + app.logLines.map(l => `[${l.t.toLocaleTimeString('es-ES')}] ${l.text}`).join('\n');
      try { await navigator.clipboard.writeText(t); toast('Registro copiado: pégalo en el chat'); } catch { toast('No se pudo copiar; haz una captura'); }
    }
    if (a === 'ping') { await onDevice('PING', () => app.link.command({ cmd: 'PING' })); }
    if (a === 'install') {
      if (app.link.state !== 'connected') { toast('Conecta tu LilyGO primero'); return; }
      const { installResources } = await import('../resources.js'); await installResources({ force: true });
    }
  }
}
