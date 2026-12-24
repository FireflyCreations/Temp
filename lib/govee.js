// Govee driver. The cloud API has no way to announce changes and allows about
// 10,000 requests a day, one device per request, so polling is spread out.
import { randomUUID } from 'node:crypto';
import { HomeError } from '../public/engine.js';

const API = 'https://openapi.api.govee.com/router/api/v1';
const DAILY = 8000, LIST_EVERY = 1_800_000;
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const cap = (x, instance) => x.capabilities?.find((c) => c.instance === instance);
const num = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) ? null : Number(v));

// `x` is an entry from the device list, `reading` the capabilities of its state answer.
// Temperatures come with no unit: they follow the unit chosen in the Govee app.
export function toDevices(x, reading = [], unit = 'F') {
  // Groups made in the Govee app have no state to read, and scenes here do the same job.
  if (/Group$/.test(x.sku)) return [];
  const read = (i) => reading.find((c) => c.instance === i)?.state?.value;
  const base = { room: 'other', source: 'govee', available: read('online') !== false };
  const id = `govee:${x.sku}:${x.device}`, name = x.deviceName || x.sku, out = [];
  if (cap(x, 'powerSwitch')) {
    const v = num(read('powerSwitch')), on = v == null ? null : v === 1;
    if (cap(x, 'brightness') && (cap(x, 'colorRgb') || cap(x, 'colorTemperatureK') || x.type === 'devices.types.light')) {
      const b = num(read('brightness')), k = num(read('colorTemperatureK')), r = cap(x, 'colorTemperatureK')?.parameters?.range;
      out.push({ ...base, id, name, type: 'light', state: { on, brightness: b == null ? null : clamp(b, 1, 100), kelvin: k || null, rgb: k ? 0 : num(read('colorRgb')), color: !!cap(x, 'colorRgb'), dimmable: true, tunable: !!r, ...(r ? { kmin: r.min, kmax: r.max } : {}) } });
    } else out.push({ ...base, id, name, type: 'switch', state: { on } });
  }
  const t = num(read('sensorTemperature')), h = num(read('sensorHumidity'));
  if (cap(x, 'sensorTemperature')) out.push({ ...base, id: `${id}:temp`, name: out.length ? `${name} temperature` : name, type: 'sensor', state: { value: t == null ? null : unit === 'F' ? Math.round((t - 32) / 1.8 * 10) / 10 : t, unit: '°C', kind: 'temperature' } });
  if (cap(x, 'sensorHumidity')) out.push({ ...base, id: `${id}:humidity`, name: `${name} humidity`, type: 'sensor', state: { value: h, unit: '%', kind: 'humidity' } });
  return out;
}

export function toCapabilities(d, p) {
  const c = (type, instance, value) => ({ type: `devices.capabilities.${type}`, instance, value });
  if (p.on === false) return [c('on_off', 'powerSwitch', 0)];
  const out = p.on ? [c('on_off', 'powerSwitch', 1)] : [];
  if (p.brightness != null) out.push(c('range', 'brightness', Math.round(p.brightness)));
  if (p.kelvin != null) out.push(c('color_setting', 'colorTemperatureK', Math.round(clamp(p.kelvin, d.state.kmin ?? 2000, d.state.kmax ?? 9000))));
  if (p.rgb != null) out.push(c('color_setting', 'colorRgb', p.rgb));
  return out;
}

export class Govee {
  static title = 'Govee';
  constructor({ key, unit = 'F', api = API, log = console.log, every = 0 }) { Object.assign(this, { key, unit, api, log, every, last: new Map(), list: [], readings: new Map() }); }

  start(home) { this.home = home; return this.loop(); }
  stop() { this.stopped = true; clearTimeout(this.timer); clearTimeout(this.check); }

  async loop() {
    let wait = 60_000;
    try {
      if (!(Date.now() - this.listedAt < LIST_EVERY)) {
        this.list = (await this.call('/user/devices')).data ?? [];
        this.listedAt = Date.now();
        if (this.stopped) return;
        this.show();
      }
      for (const x of this.list.filter((y) => !/Group$/.test(y.sku))) { if (this.stopped) return; await this.read(x); }
      wait = this.every || Math.max(30_000, Math.ceil(this.list.length * 864e5 / DAILY));
      this.home.setSource('govee', { on: true, problem: '' });
    } catch (e) {
      if (this.stopped) return;
      this.home.setSource('govee', { on: false, problem: e.message });
      this.log(`Govee: ${e.message}`);
      if (e.final) return;
      wait = e.wait ?? wait;
    }
    if (!this.stopped) this.timer = setTimeout(() => this.loop(), wait);
  }

  show() {
    this.home.ingest(this.list.flatMap((x) => toDevices(x, this.readings.get(x.device), this.unit)), { source: 'govee' });
    this.home.flush();
  }

  // One unreadable device (groups and scenes have no state) must not stop the rest.
  async read(x) {
    const asked = Date.now();
    let r;
    try { r = await this.call('/device/state', { sku: x.sku, device: x.device }); }
    catch (e) { if (e.final || e.wait || e.offline) throw e; return; }
    const id = `govee:${x.sku}:${x.device}`;
    if (this.stopped || (this.last.get(id) ?? 0) > asked - 1000) return;
    this.readings.set(x.device, r.payload?.capabilities ?? []);
    this.home.ingest(toDevices(x, this.readings.get(x.device), this.unit));
    this.home.flush();
  }

  async call(path, payload) {
    let r;
    try {
      r = await fetch(this.api + path, { method: payload ? 'POST' : 'GET', headers: { 'Govee-API-Key': this.key, 'content-type': 'application/json' },
        ...(payload ? { body: JSON.stringify({ requestId: randomUUID(), payload }) } : {}), signal: AbortSignal.timeout(15_000) });
    } catch { throw Object.assign(new HomeError('Govee could not be reached'), { offline: true }); }
    const body = await r.json().catch(() => ({})), code = r.ok ? body.code ?? 200 : r.status;
    if (code === 200) return body;
    if (code === 401 || code === 403) throw Object.assign(new HomeError('Govee refused the API key. Paste a new one in Connections.'), { final: true });
    if (code === 429) throw Object.assign(new HomeError('Govee’s request limit is used up for now'), { wait: 900_000 });
    throw new HomeError(`Govee could not do that (${String(body.msg ?? body.message ?? code).slice(0, 80)})`);
  }

  async send(d, patch) {
    const [, sku, ...rest] = d.id.split(':'), device = rest.join(':');
    this.last.set(d.id, Date.now());
    for (const capability of toCapabilities(d, patch)) await this.call('/device/control', { sku, device, capability });
    this.last.set(d.id, Date.now());
    this.home.apply(d, patch.rgb != null ? { ...patch, kelvin: null } : patch.kelvin != null ? { ...patch, rgb: 0 } : patch);
    const x = this.list.find((y) => y.sku === sku && y.device === device);
    clearTimeout(this.check);
    this.check = setTimeout(() => x && this.read(x).catch(() => {}), 4000);
  }
}
