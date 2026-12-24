// Home Assistant driver: reads entities over its WebSocket API and sends
// commands back as service calls.

import { HomeError } from '../public/engine.js';

const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const number = (v) => { const n = typeof v === 'number' ? v : v === '' || v == null ? NaN : Number(v); return Number.isFinite(n) ? n : null; };
const toC = (v, f) => (v == null ? null : f ? Math.round((v - 32) / 1.8 * 10) / 10 : v);
const CONTACTS = ['door', 'window', 'garage_door', 'opening'], SENSORS = ['temperature', 'humidity', 'power'];

// One entity to one Hearth device, or null for kinds the dashboard has no place for.
export function toDevice(e, room, fahrenheit = false) {
  const [domain] = e.entity_id.split('.'), a = e.attributes ?? {}, on = e.state === 'on';
  const available = !['unavailable', 'unknown'].includes(e.state);
  let type = domain, state;
  switch (domain) {
    case 'light': state = { on, brightness: on && a.brightness != null ? clamp(Math.round(a.brightness / 2.55), 1, 100) : null, kelvin: a.color_temp_kelvin ?? null,
      rgb: a.color_mode !== 'color_temp' && a.rgb_color ? a.rgb_color[0] * 65536 + a.rgb_color[1] * 256 + a.rgb_color[2] : 0, color: !!a.supported_color_modes?.some((m) => ['hs', 'xy', 'rgb', 'rgbw', 'rgbww'].includes(m)),
      dimmable: !!a.supported_color_modes?.some((m) => m !== 'onoff'), tunable: !!a.supported_color_modes?.includes('color_temp') }; break;
    case 'switch': case 'input_boolean': type = 'switch'; state = { on }; break;
    case 'fan': state = { on, speed: number(a.percentage) }; break;
    case 'climate': {
      const mode = { heat: 'heat', cool: 'cool', off: 'off', heat_cool: 'auto', auto: 'auto' }[e.state] ?? 'auto';
      state = { mode, target: toC(number(a.temperature), fahrenheit), current: toC(number(a.current_temperature), fahrenheit), humidity: number(a.current_humidity),
        action: ['heating', 'cooling'].includes(a.hvac_action) ? a.hvac_action : 'idle', modes: a.hvac_modes ?? [] };
      break;
    }
    case 'lock': state = { locked: e.state === 'locked' ? true : e.state === 'unlocked' || e.state === 'open' ? false : null }; break;
    case 'cover': state = { position: number(a.current_position) ?? (e.state === 'closed' ? 0 : 100), positional: a.current_position != null }; break;
    case 'media_player': type = 'media'; state = { playing: e.state === 'playing', volume: a.volume_level == null ? null : Math.round(a.volume_level * 100), title: a.media_title ?? '', artist: a.media_artist ?? '' }; break;
    case 'vacuum': state = { status: e.state === 'cleaning' ? 'cleaning' : 'docked', battery: number(a.battery_level) }; break;
    case 'camera': state = { live: true }; break;
    case 'binary_sensor': {
      const c = a.device_class;
      if (CONTACTS.includes(c)) { type = 'contact'; state = { open: on }; }
      else if (c === 'motion' || c === 'occupancy') { type = 'motion'; state = { motion: on }; }
      else if (c === 'moisture') { type = 'leak'; state = { wet: on }; }
      else if (['smoke', 'gas', 'carbon_monoxide'].includes(c)) { type = 'smoke'; state = { alarm: on }; }
      else return null;
      break;
    }
    case 'sensor': {
      if (!SENSORS.includes(a.device_class)) return null;
      let value = number(e.state), unit = a.unit_of_measurement ?? '';
      if (value != null && unit === '°F') { value = toC(value, true); unit = '°C'; }
      if (value != null && unit === 'kW') { value *= 1000; unit = 'W'; }
      state = { value, unit, kind: a.device_class };
      break;
    }
    default: return null;
  }
  return { id: e.entity_id, name: a.friendly_name ?? e.entity_id, type, room, source: 'homeassistant', available, state };
}

// A checked patch to the service calls that carry it out.
export function toCalls(d, p, fahrenheit = false) {
  const domain = d.id.split('.')[0], call = (service, data = {}) => ({ domain, service, service_data: data, target: { entity_id: d.id } });
  switch (d.type) {
    case 'light': {
      if (p.on === false) return [call('turn_off')];
      const data = {};
      if (p.brightness != null) data.brightness_pct = p.brightness;
      if (p.kelvin != null) data.color_temp_kelvin = p.kelvin;
      if (p.rgb != null) data.rgb_color = [p.rgb >> 16, (p.rgb >> 8) & 255, p.rgb & 255];
      return [call('turn_on', data)];
    }
    case 'switch': return [call(p.on ? 'turn_on' : 'turn_off')];
    case 'fan': return p.on === false ? [call('turn_off')] : p.speed != null ? [call('set_percentage', { percentage: p.speed })] : [call('turn_on')];
    case 'climate': {
      const out = [], m = d.state.modes ?? [];
      if (p.mode) out.push(call('set_hvac_mode', { hvac_mode: p.mode === 'auto' && m.includes('heat_cool') ? 'heat_cool' : p.mode }));
      if (p.target != null) out.push(call('set_temperature', { temperature: fahrenheit ? Math.round(p.target * 1.8 + 32) : p.target }));
      return out;
    }
    case 'lock': return [call(p.locked ? 'lock' : 'unlock')];
    case 'cover': return [d.state.positional ? call('set_cover_position', { position: p.position }) : call(p.position > 0 ? 'open_cover' : 'close_cover')];
    case 'media': {
      const out = [];
      if (p.volume != null) out.push(call('volume_set', { volume_level: p.volume / 100 }));
      if (p.skip) out.push(call(p.skip === 'next' ? 'media_next_track' : 'media_previous_track'));
      if (p.playing != null) out.push(call(p.playing ? 'media_play' : 'media_pause'));
      return out;
    }
    case 'vacuum': return [call(p.status === 'cleaning' ? 'start' : 'return_to_base')];
    default: return [];
  }
}

export class HomeAssistant {
  static title = 'Home Assistant';
  constructor({ url, token, log = console.log }) {
    this.url = url.replace(/\/+$/, '');
    this.token = token;
    this.log = log;
    this.pending = new Map();
    this.next = 1;
    this.retry = 1000;
    this.areaOf = new Map();
    this.hidden = new Set();
  }

  start(home) { this.home = home; this.connect(); }
  stop() { this.stopped = true; clearTimeout(this.timer); clearInterval(this.pinger); this.ws?.close(); }

  connect() {
    const ws = this.ws = new WebSocket(this.url.replace(/^http/, 'ws') + '/api/websocket');
    ws.onmessage = (m) => this.message(JSON.parse(m.data)).catch((e) => { this.log(`Home Assistant: ${e.message}`); ws.close(); });
    ws.onerror = () => {}; // close always follows
    ws.onclose = () => {
      clearInterval(this.pinger);
      for (const p of this.pending.values()) p.reject(new HomeError('Home Assistant disconnected'));
      this.pending.clear();
      if (this.stopped) return;
      this.home.setSource('homeassistant', { on: false, problem: 'Home Assistant could not be reached' });
      this.timer = setTimeout(() => this.connect(), this.retry);
      this.retry = Math.min(this.retry * 2, 60_000);
    };
  }

  request(msg, timeout = 10_000) {
    if (this.ws?.readyState !== 1) return Promise.reject(new HomeError('Home Assistant is not connected'));
    const id = this.next++;
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => { this.pending.delete(id); reject(new HomeError('Home Assistant did not answer')); }, timeout);
      this.pending.set(id, { resolve: (v) => { clearTimeout(t); resolve(v); }, reject: (e) => { clearTimeout(t); reject(e); } });
      this.ws.send(JSON.stringify({ id, ...msg }));
    });
  }

  async message(m) {
    if (m.type === 'auth_required') return this.ws.send(JSON.stringify({ type: 'auth', access_token: this.token }));
    if (m.type === 'auth_invalid') { this.log('Home Assistant refused the token. It needs a new one.'); this.stopped = true; this.home.setSource('homeassistant', { on: false, problem: 'Home Assistant refused the token. Paste a new one in Connections.' }); return this.ws.close(); }
    if (m.type === 'auth_ok') return this.sync();
    const p = this.pending.get(m.id);
    if (p && (m.type === 'result' || m.type === 'pong')) {
      this.pending.delete(m.id);
      return m.success === false ? p.reject(new HomeError(m.error?.message ?? 'Home Assistant refused that')) : p.resolve(m.result);
    }
    if (m.type === 'event') return this.changed(m.event.data);
  }

  async sync() {
    const registry = (n) => this.request({ type: `config/${n}_registry/list` });
    const [config, areas, devices, entities] = await Promise.all([this.request({ type: 'get_config' }), registry('area'), registry('device'), registry('entity')]);
    this.fahrenheit = config.unit_system?.temperature === '°F';
    const area = new Map(devices.map((d) => [d.id, d.area_id]));
    this.areaOf = new Map(entities.map((e) => [e.entity_id, e.area_id ?? area.get(e.device_id)]));
    this.hidden = new Set(entities.filter((e) => e.hidden_by || e.disabled_by || e.entity_category).map((e) => e.entity_id));
    // Subscribe before reading, so no change falls between the two.
    this.early = [];
    await this.request({ type: 'subscribe_events', event_type: 'state_changed' });
    const states = await this.request({ type: 'get_states' });
    const list = states.map((e) => this.device(e)).filter(Boolean);
    this.home.setRooms('homeassistant', areas.map((a) => ({ id: a.area_id, name: a.name })));
    if (!this.home.settings.located && config.latitude != null) {
      this.home.settings = { ...this.home.settings, name: config.location_name || this.home.settings.name, lat: config.latitude, lon: config.longitude, located: true };
      this.home.touch('settings');
    }
    this.home.ingest(list, { source: 'homeassistant' });
    states.forEach((e) => this.weather(e));
    const early = this.early; this.early = null;
    early.forEach((d) => this.changed(d));
    this.retry = 1000;
    clearInterval(this.pinger);
    this.pinger = setInterval(() => this.request({ type: 'ping' }).catch(() => this.ws.close()), 30_000);
    this.pinger.unref?.();
    this.home.setSource('homeassistant', { on: true, problem: '' });
    this.home.flush();
    this.log(`Home Assistant: ${list.length} devices`);
  }

  device(e) { return this.hidden.has(e.entity_id) ? null : toDevice(e, this.areaOf.get(e.entity_id) ?? 'other', this.fahrenheit); }

  weather(e) {
    if (!e.entity_id.startsWith('weather.') || e.attributes?.temperature == null) return;
    this.weatherId ??= e.entity_id;
    if (this.weatherId !== e.entity_id) return;
    const words = e.state.replace(/([a-z])(?=(cloudy|night)$)/, '$1 ').replace(/-/g, ' ');
    this.home.weather = { temp: toC(e.attributes.temperature, e.attributes.temperature_unit === '°F'), condition: words[0].toUpperCase() + words.slice(1) };
    this.home.touch('weather');
  }

  changed({ entity_id: id, new_state: e }) {
    if (this.early) return void this.early.push({ entity_id: id, new_state: e });
    if (!e) { if (this.home.devices.delete(id)) this.home.dirtyDevices.add(id); }
    else {
      this.weather(e);
      const d = this.device(e);
      if (d) this.home.ingest([d]);
    }
    this.home.flush();
  }

  async send(d, patch) { for (const c of toCalls(d, patch, this.fahrenheit)) await this.request({ type: 'call_service', ...c }); }

  camera(id) { return fetch(`${this.url}/api/camera_proxy/${encodeURIComponent(id)}`, { headers: { authorization: `Bearer ${this.token}` }, signal: AbortSignal.timeout(10_000) }); }
}
