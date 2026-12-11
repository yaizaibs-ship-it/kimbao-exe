// Ajustes.exe — brillo, velocidad, parpadeo, modo reposo, alternancia, reconexión y restablecer
import { app, store, toast, onDevice, syncFromStatus, restartMirror, setStatusbar, modeName, DEFAULT_CFG } from '../app.js';
import { PROTO } from '../protocol_gen.js';

const IDLE = [['KEEP', 'Seguir con lo último que envié'], ['WARDROBE', 'Mi muñeca con el outfit seleccionado'], ['SEWING', 'La animación de costura'], ['COMPUTER', 'La animación del ordenador'], ['TEXT', 'Mis frases en loop'], ['AUTO', 'Alternar automáticamente']];
const INTERVALS = [[15, '15 segundos'], [30, '30 segundos'], [60, '1 minuto'], [300, '5 minutos']];

export class SettingsApp {
  constructor(el) {
    this.el = el; this.build(); this.fill(app.cfg);
    this.onStatus = e => this.fill(app.cfg); document.addEventListener('kimbao-status', this.onStatus);
  }
  destroy() { document.removeEventListener('kimbao-status', this.onStatus); }
  build() {
    this.el.innerHTML = `
      <fieldset><legend>Pantalla</legend>
        <label class="row"><span>Brillo</span><input type="range" min="5" max="255" class="s-bright"><b class="v-bright"></b></label>
        <label class="row"><input type="checkbox" class="s-rot"> <span>Girar la pantalla 180°</span></label>
      </fieldset>
      <fieldset><legend>Animaciones</legend>
        <label class="row"><span>Velocidad</span><input type="range" min="25" max="300" step="5" class="s-speed"><b class="v-speed"></b></label>
        <label class="row"><span>Parpadeo cada</span><input type="number" min="1" max="60" class="s-bmin" style="width:64px"> – <input type="number" min="1" max="60" class="s-bmax" style="width:64px"> s</label>
      </fieldset>
      <fieldset><legend>Modo reposo</legend>
        <p class="hint">Qué muestra la LilyGO cuando cierras la app o se desconecta el Bluetooth. Sigue funcionando con batería y sin el móvil.</p>
        <label class="row"><span>Al desconectar</span><select class="s-idle">${IDLE.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
        <label class="row"><span>Cambiar de escena cada</span><select class="s-int">${INTERVALS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
        <div class="row"><span>Alternar entre</span>${['WARDROBE', 'TEXT', 'SEWING', 'COMPUTER'].map(m => `<label><input type="checkbox" class="s-auto" value="${m}"> ${modeName(m)}</label>`).join(' ')}</div>
        <label class="row"><span>Ahora mismo</span><select class="s-mode">${PROTO.modes.map(m => `<option value="${m}">${modeName(m)}</option>`).join('')}</select></label>
      </fieldset>
      <fieldset><legend>Bluetooth</legend>
        <label class="row"><input type="checkbox" class="s-rec"> <span>Reconectar automáticamente si se corta</span></label>
      </fieldset>
      <div class="row-btns">
        <button class="xp-btn primary" data-a="apply">Aplicar a mi LilyGO</button>
        <button class="xp-btn" data-a="read">Leer de la placa</button>
        <button class="xp-btn" data-a="save">Guardar en la placa</button>
        <button class="xp-btn" data-a="reset">Restablecer configuración</button>
      </div>`;
    const q = s => this.el.querySelector(s);
    q('.s-bright').oninput = e => { q('.v-bright').textContent = Math.round(e.target.value / 2.55) + '%'; clearTimeout(this._b); this._b = setTimeout(() => this.brightness(+e.target.value), 250); };
    q('.s-speed').oninput = e => { q('.v-speed').textContent = e.target.value + '%'; };
    q('.s-rec').onchange = e => { app.link.autoReconnect = e.target.checked; store.set('autoReconnect', e.target.checked); };
    this.el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => this.action(b.dataset.a));
  }
  fill(c) {
    const q = s => this.el.querySelector(s);
    q('.s-bright').value = c.brightness; q('.v-bright').textContent = Math.round(c.brightness / 2.55) + '%';
    q('.s-rot').checked = c.rotation === 3; q('.s-speed').value = c.animSpeed; q('.v-speed').textContent = c.animSpeed + '%';
    q('.s-bmin').value = c.blinkMin; q('.s-bmax').value = c.blinkMax; q('.s-idle').value = c.idleMode; q('.s-int').value = c.autoInterval;
    this.el.querySelectorAll('.s-auto').forEach(cb => cb.checked = (c.autoModes || []).includes(cb.value));
    q('.s-mode').value = c.mode; q('.s-rec').checked = app.link.autoReconnect;
    setStatusbar(this.el, app.link.state === 'connected' ? 'Valores leídos de la placa' : 'Últimos valores conocidos', `fw ${app.link.status?.fw || '—'}`);
  }
  read() {
    const q = s => this.el.querySelector(s);
    const autoModes = [...this.el.querySelectorAll('.s-auto')].filter(c => c.checked).map(c => c.value);
    const bmin = Math.max(1, Math.min(60, +q('.s-bmin').value || 5)); const bmax = Math.max(bmin, Math.min(60, +q('.s-bmax').value || 8));
    return { brightness: +q('.s-bright').value, rotation: q('.s-rot').checked ? 3 : 1, animSpeed: +q('.s-speed').value, blinkMin: bmin, blinkMax: bmax,
      idleMode: q('.s-idle').value, autoInterval: +q('.s-int').value, autoModes: autoModes.length ? autoModes : ['WARDROBE'], mode: q('.s-mode').value };
  }
  async brightness(v) {
    if (app.link.state !== 'connected') return;
    await onDevice('Brillo', () => app.link.command({ cmd: 'SET_BRIGHTNESS', value: v }), () => { app.cfg.brightness = v; });
  }
  async action(a) {
    if (a === 'apply') {
      const s = this.read();
      const r = await onDevice('Aplicar ajustes', () => app.link.command({ cmd: 'SET_SETTINGS', settings: s }), () => { Object.assign(app.cfg, s); store.set('cfg', app.cfg); restartMirror(); });
      if (r.ok) toast('Ajustes aplicados ♥');
    }
    if (a === 'read') { const r = await onDevice('Leer configuración', () => app.link.command({ cmd: 'GET_STATUS' })); if (r.ok) { this.fill(app.cfg); toast('Configuración leída de la placa'); } }
    if (a === 'save') { const r = await onDevice('Guardar configuración', () => app.link.command({ cmd: 'SAVE_CONFIG' })); if (r.ok) toast('Guardado en la memoria de la placa'); }
    if (a === 'reset') {
      if (!confirm('¿Restablecer la LilyGO? Se borran ajustes, frases y el look guardado en la placa.')) return;
      const r = await onDevice('Restablecer', () => app.link.command({ cmd: 'RESET_CONFIG' }), () => { app.cfg = { ...DEFAULT_CFG }; store.set('cfg', app.cfg); restartMirror(); });
      if (r.ok || r.demo) { this.fill(app.cfg); toast('Configuración restablecida'); }
    }
  }
}
