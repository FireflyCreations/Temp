// Devices spoken to directly over the home network: no cloud, no accounts.
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import tls from 'node:tls';
import { HomeError } from '../public/engine.js';

const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const LIMIT = 2_000_000, WAIT = 6000;
const rgbOf = (r, g, b) => r * 65536 + g * 256 + b, parts = (n) => [n >> 16, (n >> 8) & 255, n & 255];
const hsv = (n) => { const [r, g, b] = parts(n).map((x) => x / 255), max = Math.max(r, g, b), d = max - Math.min(r, g, b); const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: h * 60, s: max ? d / max : 0 }; };
const fromHs = (h, s) => { const f = (n) => { const k = (n + h / 60) % 6; return Math.round(255 * (1 - s * Math.max(0, Math.min(k, 4 - k, 1)))); }; return rgbOf(f(5), f(3), f(1)); };

function ask(dev, path, { method = 'GET', body, headers = {}, secure = false } = {}) {
  return new Promise((resolve, reject) => {
    // Home gadgets sign their own certificates, so there is no authority to check against.
    const req = (secure ? https : http).request({ host: dev.host, port: dev.port, path, method, timeout: WAIT, headers: { ...(body ? { 'content-length': Buffer.byteLength(body) } : {}), ...headers }, ...(secure ? { rejectUnauthorized: false } : {}) }, (res) => {
      let s = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { if ((s += c).length > LIMIT) req.destroy(new Error('too long')); });
      res.on('end', () => (res.statusCode < 300 ? resolve(s) : reject(Object.assign(new Error(`status ${res.statusCode}`), { status: res.statusCode, body: s }))));
      res.on('error', reject);
    });
    req.on('timeout', () => req.destroy(new Error('timed out')));
    req.on('error', reject);
    req.end(body);
  });
}
const askJson = async (dev, path, opts) => JSON.parse(await ask(dev, path, opts));
const postJson = (dev, path, data, opts = {}) => askJson(dev, path, { method: 'POST', body: JSON.stringify(data), headers: { 'content-type': 'application/json' }, ...opts });
const plain = (s = '') => s.replace(/&(lt|gt|quot|apos|amp);/g, (_, x) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[x]);
const tag = (xml, t) => plain(new RegExp(`<(?:\\w+:)?${t}(?:\\s[^>]*)?>([^<]*)<`).exec(xml)?.[1]);

// ---- TP-Link Kasa
export function scramble(s) { let k = 171; return Buffer.from(Buffer.from(s).map((x) => (k ^= x))); }
export function unscramble(b) { let k = 171; return Buffer.from(b.map((x) => { const y = x ^ k; k = x; return y; })).toString(); }
function kasaAsk(dev, msg) {
  return new Promise((resolve, reject) => {
    const s = net.connect({ host: dev.host, port: dev.port }), body = scramble(JSON.stringify(msg)), len = Buffer.alloc(4);
    let got = Buffer.alloc(0);
    len.writeUInt32BE(body.length);
    s.setTimeout(WAIT, () => s.destroy(new Error('timed out')));
    s.on('connect', () => s.write(Buffer.concat([len, body])));
    s.on('data', (d) => {
      got = Buffer.concat([got, d]);
      if (got.length > LIMIT) return s.destroy(new Error('too long'));
      if (got.length < 4 || got.length < 4 + got.readUInt32BE(0)) return;
      try { resolve(JSON.parse(unscramble(got.subarray(4)))); } catch (e) { reject(e); }
      s.destroy();
    });
    s.on('error', reject);
    s.on('close', () => reject(new Error('closed')));
  });
}
const BULB = 'smartlife.iot.smartbulb.lightingservice';
const kasa = {
  async read(dev) {
    const i = (await kasaAsk(dev, { system: { get_sysinfo: {} } })).system.get_sysinfo;
    if (i.children?.length) return i.children.map((c) => ({ part: c.id, name: c.alias, type: 'switch', state: { on: c.state === 1 } }));
    if (i.light_state) {
      const l = { ...i.light_state.dft_on_state, ...i.light_state }, color = !!i.is_color;
      return [{ name: i.alias, type: 'light', state: { on: l.on_off === 1, brightness: clamp(l.brightness ?? 100, 1, 100), dimmable: !!i.is_dimmable, tunable: !!i.is_variable_color_temp, kelvin: l.color_temp || null, color, rgb: color && !l.color_temp ? fromHs(l.hue ?? 0, (l.saturation ?? 0) / 100) : 0 } }];
    }
    const on = i.relay_state === 1;
    if (i.brightness != null) return [{ name: i.alias, type: 'light', state: { on, brightness: clamp(i.brightness, 1, 100), dimmable: true } }];
    let watts = null;
    if (/ENE/.test(i.feature ?? '')) { const r = (await kasaAsk(dev, { emeter: { get_realtime: {} } })).emeter?.get_realtime ?? {}; watts = r.power_mw != null ? r.power_mw / 1000 : r.power ?? null; }
    return [{ name: i.alias, type: 'switch', state: { on, ...(watts == null ? {} : { watts: Math.round(watts * 10) / 10 }) } }];
  },
  async send(dev, part, d, p) {
    const check = (r) => { const code = Object.values(Object.values(r)[0] ?? {})[0]?.err_code; if (code) throw new Error(`error ${code}`); };
    if (d.state.tunable !== undefined) {
      const c = p.rgb == null ? null : hsv(p.rgb);
      return check(await kasaAsk(dev, { [BULB]: { transition_light_state: { ignore_default: 1, on_off: p.on === false ? 0 : 1, ...(p.brightness ? { brightness: Math.round(p.brightness) } : {}), ...(p.kelvin ? { color_temp: Math.round(p.kelvin) } : {}), ...(c ? { color_temp: 0, hue: Math.round(c.h), saturation: Math.round(c.s * 100) } : {}) } } }));
    }
    if (p.on != null) check(await kasaAsk(dev, { ...(part ? { context: { child_ids: [part] } } : {}), system: { set_relay_state: { state: p.on ? 1 : 0 } } }));
    if (p.brightness) check(await kasaAsk(dev, { 'smartlife.iot.dimmer': { set_brightness: { brightness: Math.round(p.brightness) } } }));
  },
};

// ---- Google Cast: Chromecasts, Google and Nest speakers and displays
const RECEIVER = 'urn:x-cast:com.google.cast.receiver', MEDIA = 'urn:x-cast:com.google.cast.media', LINK = 'urn:x-cast:com.google.cast.tp.connection', BEAT = 'urn:x-cast:com.google.cast.tp.heartbeat';
const varint = (n) => { const o = []; while (n > 127) { o.push(n & 127 | 128); n >>>= 7; } return Buffer.from([...o, n]); };
export function castPack(to, ns, data) {
  const field = (i, s) => { const b = Buffer.from(s); return Buffer.concat([Buffer.from([i << 3 | 2]), varint(b.length), b]); };
  const m = Buffer.concat([Buffer.from([8, 0]), field(2, 'buttercup'), field(3, to), field(4, ns), Buffer.from([40, 0]), field(6, JSON.stringify(data))]), len = Buffer.alloc(4);
  len.writeUInt32BE(m.length);
  return Buffer.concat([len, m]);
}
export function castUnpack(b) {
  const out = {}; let at = 0;
  const int = () => { let n = 0, s = 0, x; do { x = b[at++]; n += (x & 127) * 2 ** s; s += 7; } while (x & 128 && at < b.length); return n; };
  while (at < b.length) { const k = int(); if ((k & 7) === 2) { const n = int(); out[k >> 3] = b.toString('utf8', at, at + n); at += n; } else if ((k & 7) === 0) int(); else break; }
  return { from: out[2], to: out[3], ns: out[4], data: out[6] ? JSON.parse(out[6]) : {} };
}
// One short visit: say hello, do the work, leave.
async function castVisit(dev, work) {
  const s = tls.connect({ host: dev.host, port: dev.port, rejectUnauthorized: false }), waiting = new Map();
  let buf = Buffer.alloc(0), n = 1, dead = null;
  const end = (e) => { dead ??= e; for (const w of waiting.values()) w.reject(e); waiting.clear(); };
  s.setTimeout(WAIT, () => s.destroy(new Error('timed out')));
  s.on('error', end); s.on('close', () => end(new Error('closed')));
  s.on('data', (d) => {
    buf = Buffer.concat([buf, d]);
    if (buf.length > LIMIT) return s.destroy(new Error('too long'));
    while (buf.length >= 4 && buf.length >= 4 + buf.readUInt32BE(0)) {
      const size = 4 + buf.readUInt32BE(0);
      let m; try { m = castUnpack(buf.subarray(4, size)); } catch { m = null; }
      buf = buf.subarray(size);
      if (m?.ns === BEAT && m.data.type === 'PING') s.write(castPack(m.from, BEAT, { type: 'PONG' }));
      const w = waiting.get(m?.data?.requestId);
      if (w) { waiting.delete(m.data.requestId); w.resolve(m.data); }
    }
  });
  const request = (to, ns, data) => new Promise((resolve, reject) => { if (dead) return reject(dead); const requestId = n++; waiting.set(requestId, { resolve, reject }); s.write(castPack(to, ns, { ...data, requestId })); });
  const timer = setTimeout(() => s.destroy(new Error('timed out')), WAIT * 2);
  try {
    await new Promise((r, j) => { s.once('secureConnect', r); s.once('error', j); });
    s.write(castPack('receiver-0', LINK, { type: 'CONNECT' }));
    const { status } = await request('receiver-0', RECEIVER, { type: 'GET_STATUS' }), app = status?.applications?.find((a) => a.namespaces?.some((x) => x.name === MEDIA));
    let media = null;
    if (app) { s.write(castPack(app.transportId, LINK, { type: 'CONNECT' })); media = (await request(app.transportId, MEDIA, { type: 'GET_STATUS' })).status?.[0] ?? null; }
    return await work({ status, app, media, request });
  } finally { clearTimeout(timer); s.destroy(); }
}
const cast = {
  read: (dev) => castVisit(dev, ({ status, app, media }) => [{ name: dev.name, type: 'media', state: { playing: media?.playerState === 'PLAYING' || media?.playerState === 'BUFFERING', volume: Math.round((status?.volume?.level ?? 0) * 100), title: media?.media?.metadata?.title ?? '', artist: media?.media?.metadata?.artist ?? app?.displayName ?? '' } }]),
  send: (dev, part, d, p) => castVisit(dev, async ({ app, media, request }) => {
    if (p.volume != null) await request('receiver-0', RECEIVER, { type: 'SET_VOLUME', volume: { level: p.volume / 100 } });
    if (p.playing == null && !p.skip) return;
    if (!media) { if (p.playing === false) return; throw new HomeError(`Nothing is loaded on ${d.name}. Start something from your phone first.`); }
    const r = await request(app.transportId, MEDIA, { mediaSessionId: media.mediaSessionId, ...(p.skip ? { type: 'QUEUE_UPDATE', jump: p.skip === 'next' ? 1 : -1 } : { type: p.playing ? 'PLAY' : 'PAUSE' }) });
    if (/INVALID|FAILED/.test(r.type)) throw new HomeError(`${app.displayName} on ${d.name} doesn’t allow that`);
  }),
};

// ---- Roku
const roku = {
  async read(dev) {
    const info = await ask(dev, '/query/device-info'), name = tag(info, 'user-device-name') || tag(info, 'friendly-device-name') || 'Roku', room = tag(info, 'user-device-location'), on = tag(info, 'power-mode') === 'PowerOn';
    const player = on ? await ask(dev, '/query/media-player').catch(() => '') : '', app = on ? await ask(dev, '/query/active-app').catch(() => '') : '';
    const out = [{ name, room, type: 'media', state: { playing: /<player[^>]*state="play"/.test(player), volume: null, title: tag(app, 'app') || '', artist: '' } }];
    if (tag(info, 'is-tv') === 'true') out.push({ part: 'power', name: `${name} power`, room, type: 'switch', state: { on } });
    return out;
  },
  async send(dev, part, d, p) {
    const key = p.on != null ? (p.on ? 'PowerOn' : 'PowerOff') : p.skip ? (p.skip === 'next' ? 'Fwd' : 'Rev') : p.playing != null && p.playing !== d.state.playing ? 'Play' : null;
    if (key) await ask(dev, `/keypress/${key}`, { method: 'POST' }).catch((e) => { throw e.status === 403 ? new HomeError('Roku is blocking control. On the Roku: Settings, System, Advanced system settings, Control by mobile apps, choose Enabled.') : e; });
  },
};

// ---- Sonos
const soap = (dev, service, action, args = '') => ask(dev, `/MediaRenderer/${service}/Control`, { method: 'POST', headers: { 'content-type': 'text/xml; charset="utf-8"', soapaction: `"urn:schemas-upnp-org:service:${service}:1#${action}"` },
  body: `<?xml version="1.0"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><s:Body><u:${action} xmlns:u="urn:schemas-upnp-org:service:${service}:1"><InstanceID>0</InstanceID>${args}</u:${action}></s:Body></s:Envelope>` });
const sonos = {
  async read(dev) {
    const room = tag(await ask(dev, '/xml/device_description.xml'), 'roomName') || 'Sonos';
    const [t, pos, v] = await Promise.all([soap(dev, 'AVTransport', 'GetTransportInfo'), soap(dev, 'AVTransport', 'GetPositionInfo'), soap(dev, 'RenderingControl', 'GetVolume', '<Channel>Master</Channel>')]), song = tag(pos, 'TrackMetaData');
    return [{ name: `${room} Sonos`, room, type: 'media', state: { playing: tag(t, 'CurrentTransportState') === 'PLAYING', volume: Number(tag(v, 'CurrentVolume')) || 0, title: tag(song, 'title'), artist: tag(song, 'creator') } }];
  },
  async send(dev, part, d, p) {
    if (p.volume != null) await soap(dev, 'RenderingControl', 'SetVolume', `<Channel>Master</Channel><DesiredVolume>${Math.round(p.volume)}</DesiredVolume>`);
    const act = p.skip ? (p.skip === 'next' ? 'Next' : 'Previous') : p.playing != null && p.playing !== d.state.playing ? (p.playing ? 'Play' : 'Pause') : null;
    if (act) await soap(dev, 'AVTransport', act, act === 'Play' ? '<Speed>1</Speed>' : '').catch((e) => { throw e.status === 500 ? new HomeError(`${d.name} can’t do that now. It may have nothing queued, or be following another speaker.`) : e; });
  },
};

// ---- WLED
const wled = {
  async read(dev) {
    const { state: s, info } = await askJson(dev, '/json/si'), c = s.seg?.[0]?.col?.[0];
    return [{ name: info.name || dev.name, type: 'light', state: { on: !!s.on, brightness: clamp(Math.round(s.bri / 2.55), 1, 100), dimmable: true, tunable: false, color: true, rgb: c ? rgbOf(c[0], c[1], c[2]) : 0 } }];
  },
  send: (dev, part, d, p) => postJson(dev, '/json/state', { ...(p.on != null ? { on: p.on } : {}), ...(p.brightness ? { bri: Math.round(p.brightness * 2.55) } : {}), ...(p.rgb != null ? { seg: [{ col: [parts(p.rgb)] }] } : {}) }),
};

// ---- Shelly
const shelly = {
  async read(dev) {
    const me = await askJson(dev, '/shelly'), out = [];
    if (me.auth || me.auth_en) throw new HomeError(`${dev.name} has a password set, which Buttercup can’t use yet`);
    if (me.gen >= 2) {
      const s = await askJson(dev, '/rpc/Shelly.GetStatus'), cfg = await askJson(dev, '/rpc/Shelly.GetConfig'), base = me.name || dev.name;
      for (const [k, v] of Object.entries(s)) {
        const name = cfg[k]?.name || (Object.keys(s).filter((x) => /^(switch|light|cover):/.test(x)).length > 1 ? `${base} ${Number(k.split(':')[1]) + 1}` : base), watts = v?.apower == null ? {} : { watts: v.apower };
        if (k.startsWith('switch:')) out.push({ part: k, name, type: 'switch', state: { on: v.output, ...watts } });
        if (k.startsWith('light:')) out.push({ part: k, name, type: 'light', state: { on: v.output, brightness: clamp(v.brightness ?? 100, 1, 100), dimmable: true, ...watts } });
        if (k.startsWith('cover:')) out.push({ part: k, name, type: 'cover', state: { position: v.current_pos ?? (v.state === 'closed' ? 0 : 100), positional: v.current_pos != null, ...watts } });
      }
      return out;
    }
    const s = await askJson(dev, '/status'), cfg = await askJson(dev, '/settings').catch(() => ({})), base = cfg.name || dev.name;
    if (s.rollers?.length) return s.rollers.map((r, i) => ({ part: `roller:${i}`, name: s.rollers.length > 1 ? `${base} ${i + 1}` : base, type: 'cover', state: { position: r.current_pos ?? (r.last_direction === 'close' ? 0 : 100), positional: !!r.positioning } }));
    if (s.lights?.length) return s.lights.map((l, i) => ({ part: `light:${i}`, name: s.lights.length > 1 ? `${base} ${i + 1}` : base, type: 'light', state: { on: l.ison, brightness: clamp(l.brightness ?? l.gain ?? 100, 1, 100), dimmable: l.brightness != null } }));
    return (s.relays ?? []).map((r, i) => ({ part: `relay:${i}`, name: cfg.relays?.[i]?.name || (s.relays.length > 1 ? `${base} ${i + 1}` : base), type: 'switch', state: { on: r.ison, ...(s.meters?.[i]?.power == null ? {} : { watts: s.meters[i].power }) } }));
  },
  async send(dev, part, d, p) {
    const [k, i] = part.split(':'), dim = p.brightness ? `&brightness=${Math.round(p.brightness)}` : '';
    if ((await askJson(dev, '/shelly')).gen >= 2) {
      if (k === 'cover') return ask(dev, d.state.positional ? `/rpc/Cover.GoToPosition?id=${i}&pos=${Math.round(p.position)}` : `/rpc/Cover.${p.position > 0 ? 'Open' : 'Close'}?id=${i}`);
      return ask(dev, `/rpc/${k === 'light' ? 'Light' : 'Switch'}.Set?id=${i}&on=${p.on !== false}${k === 'light' ? dim : ''}`);
    }
    if (k === 'roller') return ask(dev, `/roller/${i}?go=${d.state.positional ? `to_pos&roller_pos=${Math.round(p.position)}` : p.position > 0 ? 'open' : 'close'}`);
    return ask(dev, `/${k}/${i}?turn=${p.on === false ? 'off' : 'on'}${k === 'light' ? dim : ''}`);
  },
};

// ---- Philips Hue: one bridge, many lights
const secure = (dev) => ({ secure: dev.port !== 80 && !dev.plain });
const hue = {
  async read(dev) {
    const all = await askJson(dev, `/api/${dev.user}`, secure(dev));
    if (Array.isArray(all) && all[0]?.error) throw new HomeError('The Hue bridge no longer knows Buttercup. Search your Wi-Fi and pair it again.');
    const rooms = Object.values(all.groups ?? {}).filter((g) => g.type === 'Room'), roomOf = (n) => rooms.find((r) => r.lights?.includes(n))?.name;
    return [...Object.entries(all.lights ?? {}).map(([n, l]) => { const s = l.state, plug = /plug|on\/off/i.test(l.type), color = s.hue != null || s.xy != null;
      return { part: `light-${n}`, name: l.name, room: roomOf(n), type: plug ? 'switch' : 'light', available: s.reachable !== false,
        state: plug ? { on: s.on } : { on: s.on, brightness: clamp(Math.round((s.bri ?? 254) / 2.54), 1, 100), dimmable: s.bri != null, tunable: s.ct != null, kelvin: s.ct && s.colormode !== 'xy' && s.colormode !== 'hs' ? Math.round(1e6 / s.ct) : null, color, rgb: color && s.hue != null && s.colormode !== 'ct' ? fromHs(s.hue / 65535 * 360, s.sat / 254) : 0 } }; }),
    ...Object.entries(all.sensors ?? {}).filter(([, x]) => x.type === 'ZLLPresence').map(([n, x]) => ({ part: `sensor-${n}`, name: x.name, type: 'motion', available: x.config?.reachable !== false, state: { motion: !!x.state?.presence } }))];
  },
  async send(dev, part, d, p) {
    const c = p.rgb == null ? null : hsv(p.rgb);
    const r = await askJson(dev, `/api/${dev.user}/lights/${part.slice(6)}/state`, { ...secure(dev), method: 'PUT', body: JSON.stringify({ ...(p.on != null ? { on: p.on } : {}), ...(p.brightness ? { bri: clamp(Math.round(p.brightness * 2.54), 1, 254) } : {}), ...(p.kelvin ? { ct: clamp(Math.round(1e6 / p.kelvin), 153, 500) } : {}), ...(c ? { hue: Math.round(c.h / 360 * 65535), sat: Math.round(c.s * 254) } : {}) }) });
    const bad = r.find?.((x) => x.error);
    if (bad) throw new Error(bad.error.description);
  },
};
export async function pairHue(dev) {
  let r;
  try { r = await postJson(dev, '/api', { devicetype: 'buttercup#home' }, secure(dev)); } catch { throw new HomeError('The Hue bridge could not be reached'); }
  if (r[0]?.success?.username) return r[0].success.username;
  throw new HomeError(r[0]?.error?.type === 101 ? 'Press the round button on the Hue bridge, then tap Pair within 30 seconds.' : 'The Hue bridge refused');
}

const KINDS = { kasa, cast, roku, sonos, wled, shelly, hue };

export class Wifi {
  static title = 'Wi-Fi devices';
  constructor({ devices, log = console.log, every = 10_000, find = null, moved = null }) { Object.assign(this, { devices: devices.map((d) => ({ ...d })), log, every, find, moved, last: new Map(), known: new Map(), misses: new Map(), rooms: new Map() }); }

  start(home) {
    this.home = home;
    home.setSource('wifi', { on: true, problem: '' });
    for (const dev of this.devices) this.loop(dev);
    if (this.find) this.finder = setInterval(() => this.refind().catch(() => {}), 10 * 60_000);
  }
  stop() { this.stopped = true; clearInterval(this.finder); for (const dev of this.devices) { clearTimeout(dev.timer); clearTimeout(dev.check); } }

  async loop(dev) {
    clearTimeout(dev.timer);
    await this.read(dev);
    if (!this.stopped) dev.timer = setTimeout(() => this.loop(dev), this.every);
  }

  async read(dev) {
    const asked = Date.now();
    let list;
    try {
      list = (await KINDS[dev.kind].read(dev)).map(({ part, room, available = true, ...x }) => ({ ...x, id: `wifi|${dev.id}|${part ?? ''}`, room: room ? this.room(room) : 'other', source: 'wifi', available }));
      this.misses.set(dev.id, 0);
      if (dev.trouble) { dev.trouble = ''; this.report(); }
    } catch (e) {
      const n = (this.misses.get(dev.id) ?? 0) + 1;
      this.misses.set(dev.id, n);
      if (e instanceof HomeError && dev.trouble !== e.message) { dev.trouble = e.message; this.report(); }
      if (n < 2) return; // one missed answer on Wi-Fi is normal
      list = (this.known.get(dev.id) ?? [{ id: `wifi|${dev.id}|`, name: dev.name, type: { cast: 'media', roku: 'media', sonos: 'media', wled: 'light', kasa: 'switch', shelly: 'switch' }[dev.kind], room: 'other', source: 'wifi', state: {} }]).filter((x) => x.type).map((x) => ({ ...x, available: false }));
      if (n === 2) this.log(`${dev.name}: ${e.message}`);
    }
    if (this.stopped || (this.last.get(dev.id) ?? 0) > asked) return; // a command overtook this reading
    if (!list.some((x) => x.available === false && !x.state)) this.known.set(dev.id, list);
    this.home.ingest(list);
    this.home.flush();
  }

  report() { const t = this.devices.find((d) => d.trouble)?.trouble ?? ''; this.home.setSource('wifi', { on: !t, problem: t }); }
  room(name) {
    const id = `wf-${name.trim().toLowerCase()}`;
    if (!this.rooms.has(id)) { this.rooms.set(id, name.trim()); this.home.setRooms('wifi', [...this.rooms].map(([i, n]) => ({ id: i, name: n }))); }
    return id;
  }

  // Routers hand out new addresses now and then: look for anything that vanished.
  async refind() {
    if (!this.devices.some((d) => (this.misses.get(d.id) ?? 0) >= 2)) return;
    const found = await this.find();
    let changed = false;
    for (const f of found) { const d = this.devices.find((x) => x.id === f.id); if (d && !this.stopped && (d.host !== f.host || d.port !== f.port)) { d.host = f.host; d.port = f.port; changed = true; this.loop(d); } }
    if (changed) this.moved?.(this.devices.map(({ timer, check, trouble, ...d }) => d));
  }

  async send(d, patch) {
    const [, id, part] = d.id.split('|'), dev = this.devices.find((x) => x.id === id);
    if (!dev) throw new HomeError(`${d.name} is no longer connected`);
    try { await KINDS[dev.kind].send(dev, part, d, patch); }
    catch (e) { throw e instanceof HomeError ? e : new HomeError(`${d.name} did not respond`); }
    this.last.set(dev.id, Date.now());
    const { skip, ...now } = patch;
    if (d.type !== 'cover' && Object.keys(now).length) this.home.apply(d, now.rgb != null ? { ...now, kelvin: null } : now.kelvin != null ? { ...now, rgb: 0 } : now);
    clearTimeout(dev.check);
    dev.check = setTimeout(() => this.stopped || this.read(dev), 1500);
  }
}
