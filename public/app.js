import { Home, FIELDS, WATCH, wattsOf } from './engine.js';
import { demoHome } from './demo.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const served = $('meta[name=buttercup-mode]').content === 'server';
const HOUR = 3_600_000;

// ---- icons
const PATHS = {
  home: 'M3 11l9-8 9 8M5 9v11h14V9M10 20v-6h4v6', climate: 'M10 13V5a2 2 0 0 1 4 0v8a4.5 4.5 0 1 1-4 0zM12 9v8', energy: 'M13 2L5 14h6l-1 8 8-12h-6z',
  security: 'M12 3l8 3v5c0 5-3.5 8.500-8 10-4.500-1.500-8-5-8-10V6z', routines: 'M12 7v5l3 2M4 12a8 8 0 1 1 2.500 5.800M4 20v-4h4', devices: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5', light: 'M9 18h6M10 21h4M8.500 14.500a6 6 0 1 1 7 0c-.6.5-.5 1-.5 1.500H9c0-.5.1-1-.5-1.500z', switch: 'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4',
  fan: 'M12 12c-1-4-1-8 2-8s3 5-2 8zM12 12c4-1 8-1 8 2s-5 3-8-2zM12 12c1 4 1 8-2 8s-3-5 2-8zM12 12c-4 1-8 1-8-2s5-3 8 2z', lock: 'M6 11h12v10H6zM8.500 11V7a3.500 3.500 0 0 1 7 0v4', unlock: 'M6 11h12v10H6zM8.500 11V7a3.500 3.500 0 0 1 6.800-1',
  cover: 'M4 4h16M6 4v16M18 4v16M6 8h12M6 12h12M6 16h12', media: 'M7 3h10v18H7zM12 7h.01M12 17a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', vacuum: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM5 8h14M12 12h.01', contact: 'M6 21V3h12v18M3 21h18M14.500 12h.01',
  motion: 'M13 5.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM9 21l3-6-2-3 1-5 4 3h3M12 15l3 2v4M11 7l-4 2v3', leak: 'M12 3c4 5 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2-6 6-11z', smoke: 'M4 8h16M6 8l1 4h10l1-4M9 16c0 2 2 2 2 4M14 16c0 2 2 2 2 4', sensor: 'M10 13V5a2 2 0 0 1 4 0v8a4.500 4.500 0 1 1-4 0z',
  camera: 'M3 7h12v10H3zM15 11l6-3v8l-6-3', sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M5 19l1.500-1.500M17.500 6.500L19 5', moon: 'M20 14a8 8 0 1 1-10-10 7 7 0 0 0 10 10z', lamp: 'M8 3h8l3 9H5zM12 12v8M8 21h8', film: 'M4 5h16v14H4zM8 5v14M16 5v14M4 12h16',
  door: 'M6 21V3h12v18M3 21h18M10 12h.01', spark: 'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z', play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14', next: 'M6 5l9 7-9 7zM18 5v14', prev: 'M18 5l-9 7 9 7zM6 5v14', edit: 'M4 20l1-4L16 5l3 3L8 19z', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', close: 'M6 6l12 12M18 6L6 18', alert: 'M12 4l9 16H3zM12 10v4M12 17h.01', out: 'M14 4h5v16h-5M4 12h11M11 8l4 4-4 4',
};
const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[n] ?? PATHS.spark}"/></svg>`;
const FURNITURE = {
  living: 'M8 40h12v34H8zM80 40h12v34H80zM20 30h60v18H20zM20 48h60v26H20zM50 48v26M14 74v7M86 74v7', kitchen: 'M5 20h90v24H5zM15 25h22v14H15zM60 32h.1M72 32h.1M84 32h.1M28 62h44v26H28zM22 68v14M78 68v14',
  garage: 'M15 50l10-22h50l10 22v28H15zM28 78v8M72 78v8M15 58h70', hall: 'M30 15h40v70H30zM60 52h.1M15 85h70', office: 'M10 45h80v10H10zM16 55v32M84 55v32M32 18h36v22H32zM50 40v5', garden: 'M50 90V55M50 60C20 60 22 15 50 12c28 3 30 48 0 48zM20 90h60',
  bed: 'M18 12h64v76H18zM18 40h64M25 18h22v15H25zM53 18h22v15H53z', bath: 'M8 45h84v15c0 12-8 20-20 20H28C16 80 8 72 8 60zM18 45V22c0-10 14-10 14 0',
};
const TYPE_NAMES = { light: 'Light', switch: 'Plug or switch', fan: 'Fan', climate: 'Heating or cooling', lock: 'Lock', cover: 'Blind or garage door', media: 'Speaker or TV', vacuum: 'Vacuum', contact: 'Door or window sensor', motion: 'Motion sensor', leak: 'Leak sensor', smoke: 'Smoke alarm', sensor: 'Sensor', camera: 'Camera' };

// ---- state and connection
let S = null, local = null, offline = false;
const ui = { view: 'home', floor: '', room: '', range: 'today', q: '', type: '', log: '', confirm: '' };
const devs = () => Object.values(S.devices);
const roomName = (id) => S.rooms.find((r) => r.id === id)?.name ?? 'No room set';

function merge(p) {
  if (p.reset) S = p.reset;
  else if (S) {
    const { devices, hour, ...rest } = p;
    Object.assign(S, rest);
    for (const [id, d] of Object.entries(devices ?? {})) if (d) S.devices[id] = d; else delete S.devices[id];
    if (hour) { if (S.hours.at(-1)?.t === hour.t) S.hours[S.hours.length - 1] = hour; else S.hours.push(hour); }
  }
  render();
}
async function post(path, body) {
  const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => { throw new Error('The dashboard server could not be reached'); });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== 'api/login') login();
  if (!r.ok) throw new Error(j.error ?? 'Something went wrong');
  return j;
}
const send = (op, args) => (local ? local.dispatch(op, structuredClone(args ?? {})) : post('api/op', { op, args }));
async function act(op, args, done) {
  try { const r = await send(op, args); if (done) toast(typeof done === 'function' ? done(r) : done, r.undo?.length ? r.undo : null); return r; }
  catch (e) { toast(e.message); render(); return null; }
}

let events = null;
function connect() {
  events?.close();
  events = new EventSource('api/events');
  events.onmessage = (m) => { offline = false; merge(JSON.parse(m.data)); };
  events.onerror = async () => {
    offline = true;
    const me = await fetch('api/me').catch(() => null);
    if (me?.status === 401) { events.close(); login(); }
    else { if (events.readyState === 2) setTimeout(connect, 3000); if (S) render(); }
  };
}
function login() {
  if ($('#pw')) return;
  dialog(`<form data-form="login"><h2>Sign in</h2><label>Password<input id="pw" type="password" autocomplete="current-password" required autofocus></label><p class="err"></p><button class="btn go">Sign in</button></form>`, true);
}
function start() {
  if (served) return connect();
  const KEY = 'hearth-1';
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* storage is off: start fresh */ }
  try { local = new Home({ saved, seed: demoHome }); } catch { local = new Home({ seed: demoHome }); }
  local.onPatch((p) => merge(structuredClone(p)));
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(local)); } catch { /* not kept */ } };
  setInterval(() => local.tick(), 2000);
  setInterval(keep, 5000);
  addEventListener('pagehide', keep);
  merge({ reset: structuredClone(local.snapshot()) });
}

// ---- wording
const F = () => S.settings.units === 'F' || (S.settings.units === 'auto' && /^en-(US|LR|BS|BZ|KY|PW)$/.test(navigator.language));
const deg = (c, dp = 0) => (c == null ? '–' : `${(F() ? c * 1.8 + 32 : c).toFixed(dp)}°`);
const clock = (t) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const wall = (hm) => { const [h, m] = hm.split(':'); return clock(new Date(2026, 0, 1, h, m)); };
const day = (t) => new Date(t).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
const watts = (w) => (w >= 1000 ? `${(w / 1000).toFixed(1)} kW` : `${Math.round(w)} W`);
const money = (n) => `${S.settings.currency}${n.toFixed(2)}`;
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;

function isOn(d) { const s = d.state; return !!(s.on || s.playing || s.open || s.motion || s.wet || s.alarm || s.locked === false || s.status === 'cleaning' || (d.type === 'climate' && s.action !== 'idle')); }
function status(d) {
  const s = d.state, un = 'Not known yet';
  if (d.available === false) return 'Offline';
  switch (d.type) {
    case 'light': return s.on == null ? un : s.on ? (s.brightness ? `${s.brightness}%` : 'On') : 'Off';
    case 'switch': return s.on == null ? un : s.on ? (s.watts ? `On, using ${watts(s.watts)}` : 'On') : 'Off';
    case 'fan': return s.on == null ? un : s.on ? (s.speed ? `${s.speed}%` : 'On') : 'Off';
    case 'climate': return `${deg(s.current, 1)} now${s.action === 'idle' ? '' : `, ${s.action}`}`;
    case 'lock': return s.locked == null ? un : s.locked ? 'Locked' : 'Unlocked';
    case 'cover': return s.position == null ? un : s.position === 0 ? 'Closed' : s.position === 100 ? 'Open' : `${s.position}% open`;
    case 'media': return s.playing ? [s.title, s.artist].filter(Boolean).join(', ') || 'Playing' : 'Paused';
    case 'vacuum': return `${s.status === 'cleaning' ? 'Cleaning' : 'Docked'}${s.battery == null ? '' : `, battery ${Math.round(s.battery)}%`}`;
    case 'contact': return s.open ? 'Open' : 'Closed';
    case 'motion': return s.motion ? 'Movement now' : 'Clear';
    case 'leak': return s.wet ? 'Water detected' : 'Dry';
    case 'smoke': return s.alarm ? 'Going off' : 'Clear';
    case 'sensor': return s.value == null ? un : s.kind === 'temperature' ? deg(s.value, 1) : s.kind === 'power' ? watts(s.value) : `${Math.round(s.value)}${s.unit}`;
    default: return S.simulated ? 'No picture in the sample house' : '';
  }
}

// ---- controls
const toggle = (d, key, on) => `<button class="sw" role="switch" aria-checked="${!!on}" aria-label="${esc(d.name)}" data-act="set" data-id="${esc(d.id)}" data-key="${key}" data-val="${!on}"><i></i></button>`;
const slide = (d, key, val, min, max, label, step = 1) => `<input type="range" id="s-${key}-${esc(d.id)}" min="${min}" max="${max}" step="${step}" value="${val ?? min}" style="--v:${((val ?? min) - min) / (max - min) * 100}%" aria-label="${esc(`${d.name} ${label}`)}" data-id="${esc(d.id)}" data-key="${key}">`;
const btn = (d, key, val, body, label, cls = '') => `<button class="btn ${cls}" data-act="set" data-id="${esc(d.id)}" data-key="${key}" data-val='${esc(JSON.stringify(val))}' ${label ? `aria-label="${esc(label)}"` : ''}>${body}</button>`;

function control(d, { place = false } = {}) {
  const s = d.state, live = d.available !== false;
  let end = '', more = '';
  if (live) switch (d.type) {
    case 'light':
      end = toggle(d, 'on', s.on);
      if (s.on && s.dimmable !== false) more = slide(d, 'brightness', s.brightness, 1, 100, 'brightness');
      if (s.on && (s.tunable || (s.tunable === undefined && s.kelvin && s.dimmable !== false))) more += slide(d, 'kelvin', Math.min(6500, Math.max(2200, s.kelvin || 2700)), 2200, 6500, 'warmth, from warm to cool', 100) + '<span class="small soft warmth">Warm to cool</span>';
      if (s.on && s.color) more += `<input type="color" id="c-rgb-${esc(d.id)}" value="#${(s.rgb || 0xffd9a0).toString(16).padStart(6, '0')}" aria-label="${esc(d.name)} colour" data-id="${esc(d.id)}" data-key="rgb">`;
      break;
    case 'switch': end = toggle(d, 'on', s.on); break;
    case 'fan': end = toggle(d, 'on', s.on); if (s.on) more = slide(d, 'speed', s.speed, 1, 100, 'speed'); break;
    case 'climate': more = stepper(d); break;
    case 'lock': {
      const asking = ui.confirm === d.id;
      end = s.locked === false ? btn(d, 'locked', true, `${icon('lock')}Lock`, '', 'go') : `<button class="btn ${asking ? 'bad' : ''}" data-act="unlock" data-id="${esc(d.id)}">${asking ? 'Tap to unlock' : 'Unlock'}</button>`;
      break;
    }
    case 'cover':
      if (s.positional === false) end = btn(d, 'position', s.position ? 0 : 100, s.position ? 'Close' : 'Open');
      else more = btn(d, 'position', 0, 'Close') + slide(d, 'position', s.position, 0, 100, 'how far open') + btn(d, 'position', 100, 'Open');
      break;
    case 'media':
      end = btn(d, 'playing', !s.playing, icon(s.playing ? 'pause' : 'play'), `${s.playing ? 'Pause' : 'Play'} ${d.name}`, 'sq');
      more = btn(d, 'skip', 'previous', icon('prev'), 'Previous track', 'sq') + btn(d, 'skip', 'next', icon('next'), 'Next track', 'sq') + (s.volume == null ? '' : slide(d, 'volume', s.volume, 0, 100, 'volume'));
      break;
    case 'vacuum': end = btn(d, 'status', s.status === 'cleaning' ? 'docked' : 'cleaning', s.status === 'cleaning' ? 'Send home' : 'Clean'); break;
    case 'camera': if (!S.simulated) more = `<button class="btn" data-act="camera" data-id="${esc(d.id)}">Show picture</button>`; break;
    case 'contact': case 'motion': case 'leak': case 'smoke':
      if (S.simulated) { const k = { contact: 'open', motion: 'motion', leak: 'wet', smoke: 'alarm' }[d.type]; end = btn(d, k, !s[k], s[k] ? 'Clear' : 'Test', `${s[k] ? 'Clear' : 'Test'} ${d.name}`); }
  }
  const sub = [place ? roomName(d.room) : '', status(d)].filter(Boolean).join(' · ');
  return `<div class="dev ${isOn(d) ? 'on' : ''} ${live ? '' : 'off'}">${icon(d.type === 'lock' && s.locked === false ? 'unlock' : d.type)}<div><div class="nm">${esc(d.name)}</div><div class="small soft">${esc(sub)}</div></div>
    <div class="seg">${end}${place ? `<button class="btn sq" data-act="device" data-id="${esc(d.id)}" aria-label="Edit ${esc(d.name)}">${icon('edit')}</button>` : ''}</div>${more ? `<div class="more">${more}</div>` : ''}</div>`;
}
function stepper(d) {
  const s = d.state;
  if (s.mode === 'off') return btn(d, 'mode', s.modes?.find((m) => m !== 'off') ?? 'heat', 'Turn on');
  if (s.target == null) return '<span class="soft">No target set</span>';
  return `<button class="btn sq" data-act="warm" data-id="${esc(d.id)}" data-by="-1" aria-label="Lower ${esc(d.name)}">${icon('minus')}</button><b>${deg(s.target, F() ? 0 : 1)}</b><button class="btn sq" data-act="warm" data-id="${esc(d.id)}" data-by="1" aria-label="Raise ${esc(d.name)}">${icon('plus')}</button>`;
}

// ---- pages
const NAV = [['home', 'Home'], ['climate', 'Climate'], ['energy', 'Energy'], ['security', 'Security'], ['routines', 'Routines'], ['devices', 'Devices']];
const power = () => {
  const { meter, solar } = S.settings, sum = devs().filter((d) => d.id !== meter && d.id !== solar).reduce((a, d) => a + Math.max(0, wattsOf(d)), 0), one = (id) => (S.devices[id] ? Math.max(0, wattsOf(S.devices[id])) : 0);
  return { use: meter ? one(meter) : sum, solar: one(solar) };
};
const metered = () => devs().some((d) => d.state.watts != null || d.state.kind === 'power');
const total = (h, k) => h.reduce((a, x) => a + (x[k] ?? 0), 0);
const today = () => { const t = new Date().setHours(0, 0, 0, 0); return S.hours.filter((h) => h.t >= t); };

function home() {
  if (!devs().length) return empty();
  const floors = [...new Set(S.rooms.map((r) => r.floor ?? ''))];
  if (!floors.includes(ui.floor)) ui.floor = floors[0];
  const byRoom = Object.groupBy(devs(), (d) => d.room);
  const rooms = S.rooms.filter((r) => (r.floor ?? '') === ui.floor && (r.w || byRoom[r.id]));
  if (!rooms.some((r) => r.id === ui.room)) ui.room = (rooms.find((r) => byRoom[r.id]?.some((d) => d.type === 'light' && d.state.on)) ?? rooms[0])?.id;
  const planned = rooms.every((r) => r.w);
  const tile = (r) => {
    const ds = byRoom[r.id] ?? [], lit = ds.filter((d) => d.type === 'light' && d.state.on && d.available !== false), top = Math.max(0, ...lit.map((d) => d.state.brightness ?? 100));
    const temp = ds.find((d) => d.type === 'climate' && d.state.current != null)?.state.current ?? ds.find((d) => d.state.kind === 'temperature')?.state.value;
    const marks = [['contact', 'open', 'Open'], ['lock', 'unlocked', 'Unlocked'], ['media', 'playing', 'Playing'], ['motion', 'motion', 'Movement'], ['leak', 'wet', 'Water'], ['smoke', 'alarm', 'Smoke'], ['vacuum', 'cleaning', 'Cleaning']]
      .filter(([t]) => ds.some((d) => d.type === t && isOn(d))).map(([t, , l]) => `<span title="${l}">${icon(t === 'lock' ? 'unlock' : t)}<span class="vh">${l}</span></span>`).join('');
    const pos = planned ? `left:${r.x / 12 * 100}%;top:${r.y / 8 * 100}%;width:${r.w / 12 * 100}%;height:${r.h / 8 * 100}%;` : '';
    return `<button class="room ${lit.length ? 'lit' : ''} ${r.kind === 'garden' ? 'out' : ''}" style="${pos}--on:${lit.length ? 62 + top * 0.38 : 0}%" aria-pressed="${r.id === ui.room}" data-act="room" data-id="${esc(r.id)}">
      ${FURNITURE[r.kind] ? `<svg class="furn" viewBox="0 0 100 100" preserveAspectRatio="xMaxYMax meet" aria-hidden="true"><path d="${FURNITURE[r.kind]}"/></svg>` : ''}<b>${esc(r.name)}</b><span>${temp == null ? (lit.length ? many(lit.length, 'light') + ' on' : '') : deg(temp)}</span><span class="marks">${marks}</span></button>`;
  };
  const here = byRoom[ui.room] ?? [], order = Object.keys(FIELDS), lights = here.filter((d) => d.type === 'light'), anyOn = lights.some((d) => d.state.on);
  const allLit = devs().filter((d) => d.type === 'light' && d.state.on).length, open = devs().filter((d) => d.type === 'contact' && d.state.open), p = power(), t = today(), zones = devs().filter((d) => d.type === 'climate');
  return `<div class="plan"><div class="in"><div>
      <div class="floors">${floors.length > 1 ? floors.map((f) => `<button class="pill" aria-pressed="${f === ui.floor}" data-act="floor" data-id="${esc(f)}">${esc(f || 'Rooms')}</button>`).join('') : ''}
        ${allLit ? `<button class="pill" data-act="alloff">${icon('light')}Turn off ${many(allLit, 'light')}</button>` : ''}</div>
      <div class="house ${planned ? '' : 'auto'}">${rooms.map(tile).join('')}</div></div>
    <div class="panel"><div class="head"><h2>${esc(roomName(ui.room))}</h2>${lights.length > 1 ? `<button class="btn" data-act="roomlights" data-val="${!anyOn}">${anyOn ? 'Lights off' : 'Lights on'}</button>` : ''}</div>
      ${here.sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type)).map((d) => control(d)).join('') || '<p class="soft">Nothing in this room yet.</p>'}</div>
  <section><div class="head"><h2>Scenes</h2><button class="btn" data-act="scene">${icon('plus')}New scene</button></div>
    ${S.scenes.length ? `<div class="scenes">${S.scenes.map((s) => `<div class="scene"><button class="run" data-act="apply" data-id="${s.id}">${icon(s.icon)}${esc(s.name)}</button><button class="ed" data-act="scene" data-id="${s.id}" aria-label="Edit ${esc(s.name)}">${icon('edit')}</button></div>`).join('')}</div>` : '<p class="soft">Set your lights and heating how you like them, then save that as a scene.</p>'}</section></div></div>
  <section><h2>Right now</h2><div class="facts">
    ${metered() ? `<div><b>${watts(p.use)}</b>being used</div><div><b>${total(t, 'use').toFixed(1)} kWh</b>today</div>` : `<div><b>${allLit}</b>${allLit === 1 ? 'light' : 'lights'} on</div><div><b>${devs().filter((d) => d.available === false).length}</b>devices offline</div>`}
    <div><b>${zones.length ? deg(zones[0].state.current) : S.weather ? deg(S.weather.temp) : '–'}</b>${zones.length ? 'inside' : 'outside'}</div>
    <div><b>${open.length || 'None'}</b>${open.length ? esc(`open: ${list(open.map((d) => d.name))}`) : 'open doors or windows'}</div></div></section>`;
}
function empty() {
  return `<section><h1>No devices yet</h1><p style="margin:12px 0 18px;max-width:60ch">${Object.values(S.sources).some((x) => !x.on && x.problem) ? 'A connection needs attention. Its message is at the top of the page.' : 'Reading your home. This can take a minute the first time.'}</p><button class="btn go" data-act="connections">Open Connections</button></section>`;
}

function climate() {
  const z = devs().filter((d) => d.type === 'climate'), other = devs().filter((d) => ['temperature', 'humidity'].includes(d.state.kind));
  if (!z.length && !other.length) return '<section><h1>Climate</h1><p class="soft">No heating, cooling or temperature sensors are connected.</p></section>';
  const busy = z.filter((d) => d.state.action !== 'idle');
  return `<section><h1>${busy.length ? esc(`${list(busy.map((d) => d.name))} ${busy.length > 1 ? 'are' : 'is'} ${busy[0].state.action}`) : z.length ? 'Heating is resting' : 'Climate'}</h1>
    <div class="zones">${z.map((d) => { const s = d.state; return `<div class="zone"><h3>${esc(d.name)}</h3><div class="big">${deg(s.current, 1)}</div><p class="soft">${s.humidity == null ? '' : `${Math.round(s.humidity)}% humidity, `}${s.mode === 'off' ? 'off' : s.action}</p>
      <div class="step">${stepper(d)}</div><div class="seg">${(s.modes?.length ? s.modes.filter((m) => FIELDS.climate.mode.of.includes(m)) : ['heat', 'cool', 'auto', 'off']).map((m) => `<button class="pill" aria-pressed="${s.mode === m}" data-act="set" data-id="${esc(d.id)}" data-key="mode" data-val='"${m}"'>${m[0].toUpperCase() + m.slice(1)}</button>`).join('')}</div></div>`; }).join('')}</div></section>
    <section class="two"><div><h2>Last 24 hours</h2>${tempChart(z.slice(0, 3))}</div><div><h2>Other readings</h2>${other.map((d) => control(d, { place: true })).join('') || '<p class="soft">No other sensors.</p>'}</div></section>`;
}

const RANGES = { today: 'Today', week: '7 days', month: '30 days' };
function buckets() {
  if (ui.range === 'today') {
    const t0 = new Date().setHours(0, 0, 0, 0), h = new Map(today().map((x) => [x.t, x]));
    return Array.from({ length: 24 }, (_, i) => { const t = new Date(t0).setHours(i); return { t, label: new Date(t).toLocaleTimeString([], { hour: 'numeric' }), long: clock(t), ...pickE(h.get(t) ? [h.get(t)] : []) }; });
  }
  const n = ui.range === 'week' ? 7 : 30, by = Object.groupBy(S.hours, (x) => new Date(x.t).setHours(0, 0, 0, 0));
  return Array.from({ length: n }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (n - 1 - i)); const t = +d; return { t, label: n === 7 ? d.toLocaleDateString([], { weekday: 'short' }) : d.toLocaleDateString([], { day: 'numeric', month: 'short' }), long: day(t), ...pickE(by[t] ?? []) }; });
}
const pickE = (h) => { const rooms = {}; for (const x of h) for (const [k, v] of Object.entries(x.rooms)) rooms[k] = (rooms[k] ?? 0) + v; const use = total(h, 'use'), grid = Math.min(use, total(h, 'grid')); return { use, grid, own: use - grid, solar: total(h, 'solar'), rooms }; };

function energy() {
  if (!metered()) return '<section><h1>Energy</h1><p style="max-width:60ch">None of your connected devices report power. Add a plug or meter that does, and use, cost and room totals appear here.</p></section>';
  const b = buckets(), use = total(b, 'use'), grid = total(b, 'grid'), own = total(b, 'own'), solar = total(b, 'solar'), p = power(), hasSolar = !!S.settings.solar;
  const rooms = {}; for (const x of b) for (const [k, v] of Object.entries(x.rooms)) rooms[k] = (rooms[k] ?? 0) + v;
  const top = Object.entries(rooms).sort((x, y) => y[1] - x[1]).filter(([, v]) => v > 0.005), max = top[0]?.[1] ?? 1;
  const now = devs().filter((d) => d.id !== S.settings.solar && d.id !== S.settings.meter && wattsOf(d) >= 1).sort((x, y) => wattsOf(y) - wattsOf(x)).slice(0, 6);
  return `<section><div class="head"><h1>${hasSolar && use > 0 ? `Solar covered ${Math.round(own / use * 100)}% of what you used` : `${use.toFixed(1)} kWh used`}</h1></div>
    <div class="seg" style="margin-top:12px">${Object.entries(RANGES).map(([k, l]) => `<button class="pill" aria-pressed="${ui.range === k}" data-act="range" data-id="${k}">${l}</button>`).join('')}</div>
    <div class="facts"><div><b>${use.toFixed(1)} kWh</b>used</div><div><b>${money(grid * S.settings.price)}</b>for ${grid.toFixed(1)} kWh from the grid</div>${hasSolar ? `<div><b>${solar.toFixed(1)} kWh</b>made by solar</div>` : ''}<div><b>${watts(p.use)}</b>being used now${hasSolar ? `, ${watts(p.solar)} solar` : ''}</div></div></section>
    <section class="two"><div><h2>${ui.range === 'today' ? 'Use by hour' : 'Use by day'}, kWh</h2>${energyChart(b, hasSolar)}
      <details id="etab"><summary>Show as a table</summary><div class="scroll"><table><thead><tr><th>${ui.range === 'today' ? 'Hour' : 'Day'}</th><th>Used</th>${hasSolar ? '<th>From solar</th>' : ''}<th>From grid</th></tr></thead><tbody>${b.filter((x) => x.use).map((x) => `<tr><td>${esc(x.long)}</td><td>${x.use.toFixed(2)}</td>${hasSolar ? `<td>${x.own.toFixed(2)}</td>` : ''}<td>${x.grid.toFixed(2)}</td></tr>`).join('')}</tbody></table></div></details></div>
    <div><h2>By room, kWh</h2><div class="bars">${top.map(([k, v]) => `<div><span>${esc(roomName(k))}</span><i style="width:${v / max * 100}%"></i><span>${v.toFixed(1)}</span></div>`).join('') || '<p class="soft">Nothing yet.</p>'}</div>
      <h2 style="margin-top:28px">Using most right now</h2>${now.map((d) => `<div class="dev">${icon(d.type)}<div class="nm">${esc(d.name)}</div><span>${watts(wattsOf(d))}</span></div>`).join('')}</div></section>
    ${S.simulated ? '<p class="small soft" style="margin-top:20px">Energy history here is made up for the sample house.</p>' : ''}`;
}

// ---- charts (drawn at real width, so text never scales)
let width = 600;
const nice = (m) => { const e = 10 ** Math.floor(Math.log10(m || 1)); return [1, 2, 2.5, 5, 10].map((x) => x * e).find((x) => x * 4 >= m && x * 4 / m < 4) ?? m / 4; };
function energyChart(b, hasSolar) {
  const H = 240, L = 36, B = 26, W = width, step = nice(Math.max(...b.map((x) => x.use), 0.1)), top = Math.ceil(Math.max(...b.map((x) => x.use), 0.1) / step) * step;
  const y = (v) => 8 + (H - B - 8) * (1 - v / top), slot = (W - L) / b.length, bw = Math.min(24, Math.max(3, slot - 3)), every = Math.ceil(b.length / Math.max(2, Math.floor((W - L) / 62)));
  const bar = (x, v0, v1, fill, round) => { const a = y(v1), h = Math.max(0, y(v0) - a - (round ? 0 : 2)); if (h < 0.5) return ''; const r = round ? Math.min(4, bw / 2, h) : 0; return `<path d="M${x} ${a + h}V${a + r}q0 ${-r} ${r} ${-r}H${x + bw - r}q${r} 0 ${r} ${r}V${a + h}z" fill="var(${fill})"/>`; };
  let g = '';
  for (let v = 0; v <= top + 1e-9; v += step) g += `<line class="gl" x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 7}" y="${y(v) + 4}" text-anchor="end">${+v.toFixed(2)}</text>`;
  g += b.map((x, i) => { const cx = L + slot * i, left = cx + (slot - bw) / 2;
    // Grid sits at the baseline with solar on top; the 2px gap is cut from the lower one.
    const both = x.own > 0.004 && x.grid > 0.004;
    const gridBar = both ? `<g transform="translate(0 2)">${bar(left, 0, x.grid, '--grid', false)}</g>` : bar(left, 0, x.grid, '--grid', true);
    return `<g class="hit" tabindex="0" role="img" data-tip="${esc(`${x.use.toFixed(2)} kWh used\n${hasSolar ? `${x.own.toFixed(2)} from solar\n${x.grid.toFixed(2)} from grid\n` : ''}${x.long}`)}" aria-label="${esc(`${x.long}: ${x.use.toFixed(2)} kWh`)}"><rect x="${cx}" y="0" width="${slot}" height="${H - B}"/>${gridBar}${bar(left, x.grid, x.use, '--solar', true)}</g>${i % every ? '' : `<text x="${cx + slot / 2}" y="${H - 6}" text-anchor="middle">${esc(x.label)}</text>`}`; }).join('');
  return `<div class="chart"><svg height="${H}" viewBox="0 0 ${W} ${H}">${g}</svg></div>${hasSolar ? '<div class="key"><span><i style="background:var(--solar)"></i>From solar</span><span><i style="background:var(--grid)"></i>From the grid</span></div>' : ''}`;
}
function tempChart(zones) {
  const from = Date.now() - 24 * HOUR, h = S.hours.filter((x) => x.t >= from), conv = (c) => (c == null ? null : F() ? c * 1.8 + 32 : c);
  const series = [...zones.map((d, i) => ({ name: d.name, color: ['--grid', '--s2', '--s3'][i], get: (x) => conv(x.temps[d.id]) })), { name: 'Outside', color: '--soft', get: (x) => conv(x.out) }].filter((s) => h.some((x) => s.get(x) != null));
  if (h.length < 2 || !series.length) return '<p class="soft" style="margin-top:12px">The chart fills in as readings arrive, one point an hour.</p>';
  const W = width, H = 250, L = 36, B = 26, all = h.flatMap((x) => series.map((s) => s.get(x))).filter((v) => v != null), step = F() ? 10 : 5, lo = Math.floor(Math.min(...all) / step) * step, hi = Math.ceil((Math.max(...all) + 0.1) / step) * step;
  const X = (t) => L + (W - L - 8) * (t - h[0].t) / (h.at(-1).t - h[0].t), Y = (v) => 8 + (H - B - 8) * (1 - (v - lo) / (hi - lo)), slot = (W - L) / h.length, every = Math.ceil(h.length / Math.max(2, Math.floor((W - L) / 66)));
  let g = '';
  for (let v = lo; v <= hi; v += step) g += `<line class="gl" x1="${L}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${v}°</text>`;
  for (const s of series) { let pen = 'M'; const d = h.map((x) => { const v = s.get(x); if (v == null) { pen = 'M'; return ''; } const o = `${pen}${X(x.t).toFixed(1)} ${Y(v).toFixed(1)}`; pen = 'L'; return o; }).join(''); g += `<path d="${d}" fill="none" stroke="var(${s.color})" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`; }
  g += h.map((x, i) => `<g class="hit" tabindex="0" role="img" aria-label="${esc(`${clock(x.t)}: ${series.map((s) => `${s.name} ${s.get(x)?.toFixed(1) ?? 'no reading'}`).join(', ')}`)}" data-tip="${esc(`${series.map((s) => `${s.get(x)?.toFixed(1) ?? '–'}° ${s.name}`).join('\n')}\n${clock(x.t)}`)}"><rect x="${X(x.t) - slot / 2}" y="0" width="${slot}" height="${H - B}"/><line class="x" stroke="var(--ink)" x1="${X(x.t)}" x2="${X(x.t)}" y1="8" y2="${H - B}"/></g>${i % every || i > h.length - every / 2 ? '' : `<text x="${X(x.t)}" y="${H - 6}" text-anchor="${i ? 'middle' : 'start'}">${esc(new Date(x.t).toLocaleTimeString([], { hour: 'numeric' }))}</text>`}`).join('');
  return `<div class="chart"><svg height="${H}" viewBox="0 0 ${W} ${H}">${g}</svg></div><div class="key">${series.map((s) => `<span><i class="ln" style="background:var(${s.color})"></i>${esc(s.name)}</span>`).join('')}</div>
    <details id="ttab"><summary>Show as a table</summary><div class="scroll"><table><thead><tr><th>Time</th>${series.map((s) => `<th>${esc(s.name)}</th>`).join('')}</tr></thead><tbody>${h.map((x) => `<tr><td>${clock(x.t)}</td>${series.map((s) => `<td>${s.get(x)?.toFixed(1) ?? '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
}

const left = () => Math.max(0, Math.ceil((S.alarm.until - Date.now()) / 1000));
function alarmText() {
  const a = S.alarm;
  return { off: 'The alarm is off', arming: `Arming in ${left()} seconds`, armed: a.mode === 'away' ? 'Armed, everyone is out' : 'Armed, you are home', pending: `${a.cause}. Alarm in ${left()} seconds`, triggered: `Alarm: ${a.cause}` }[a.status];
}
function security() {
  const a = S.alarm, of = (...t) => devs().filter((d) => t.includes(d.type)), kinds = { '': 'Everything', device: 'Devices', routine: 'Routines', scene: 'Scenes', alarm: 'Alarm', alert: 'Alerts' };
  const log = S.log.filter((l) => !ui.log || l.kind === ui.log), locks = of('lock', 'camera'), sense = of('contact', 'smoke', 'leak', 'motion');
  return `<div class="guard ${['pending', 'triggered'].includes(a.status) ? 'alarm' : a.mode === 'off' ? '' : 'set'}">${icon('security')}<h1>${esc(alarmText())}</h1>
      <div class="seg">${[['off', 'Off'], ['home', 'Home'], ['away', 'Away']].map(([m, l]) => `<button class="pill" aria-pressed="${a.mode === m}" data-act="alarm" data-id="${m}">${l}</button>`).join('')}</div>
      <p class="small soft" style="flex-basis:100%">Home watches doors and locks. Away also watches for movement. It warns on this dashboard only: it does not sound a siren or call anyone.${S.hasPin ? '' : ' Set a PIN in Settings so not just anyone can turn it off.'}</p></div>
    <section class="two" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))"><div><h2>Locks and cameras</h2>${locks.map((d) => control(d, { place: true })).join('') || '<p class="soft">None connected.</p>'}</div><div><h2>Sensors</h2>${sense.map((d) => control(d, { place: true })).join('') || '<p class="soft">None connected.</p>'}</div></section>
    <section><div class="head"><h2>Activity</h2><select id="logkind" data-ui="log" aria-label="Show" style="width:auto">${Object.entries(kinds).map(([k, l]) => `<option value="${k}" ${ui.log === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <ul class="log">${log.slice(0, 80).map((l) => `<li><time>${clock(l.t)}</time><span>${esc(l.text)}${l.who ? ` <span class="soft">by ${esc(l.who)}</span>` : ''}${l.t < new Date().setHours(0, 0, 0, 0) ? ` <span class="soft">${day(l.t)}</span>` : ''}</span></li>`).join('') || '<li><span></span><span class="soft">Nothing has happened yet.</span></li>'}</ul></section>`;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WORDS = { on: ['turns on', 'turns off'], open: ['opens', 'closes'], motion: ['sees movement', 'goes quiet'], locked: ['locks', 'unlocks'], playing: ['starts playing', 'stops playing'], wet: ['finds water', 'dries out'], alarm: ['goes off', 'clears'] };
const isTemp = (d, f) => f === 'current' || (f === 'value' && d?.state.kind === 'temperature');
function whenText(t) {
  if (t.kind === 'time') { const k = t.days.join(''); return `${wall(t.at)} ${k === '0123456' ? 'every day' : k === '12345' ? 'on weekdays' : k === '06' ? 'at weekends' : `on ${list(t.days.map((d) => DAYS[d]))}`}`; }
  if (t.kind === 'sun') return t.offset ? `${Math.abs(t.offset)} minutes ${t.offset < 0 ? 'before' : 'after'} ${t.event}` : `At ${t.event}`;
  const d = S.devices[t.device], n = d?.name ?? 'A missing device';
  return t.op === 'is' ? `When ${n} ${WORDS[t.field][t.value ? 0 : 1]}` : `When ${n} goes ${t.op} ${isTemp(d, t.field) ? deg(t.value) : t.value}${t.field === 'position' || t.field === 'battery' ? '%' : ''}`;
}
function setText(d, s) {
  if (!d) return 'a missing device';
  const n = d.name;
  if (s.on === false) return `${n} off`; if (s.brightness || s.speed) return `${n} to ${s.brightness ?? s.speed}%`; if (s.on) return `${n} on`;
  if (s.locked) return `lock ${n}`; if (s.locked === false) return `unlock ${n}`; if (s.position != null) return `${n} ${s.position === 0 ? 'closed' : s.position === 100 ? 'open' : `${s.position}% open`}`;
  if (s.target != null) return `${n} to ${deg(s.target)}`; if (s.mode) return `${n} to ${s.mode}`; if (s.playing != null) return `${s.playing ? 'play' : 'pause'} ${n}`; if (s.status) return s.status === 'cleaning' ? `start ${n}` : `send ${n} home`; return n;
}
const doText = (a) => (a.kind === 'scene' ? `${S.scenes.find((s) => s.id === a.scene)?.name ?? 'missing'} scene` : a.kind === 'device' ? setText(S.devices[a.device], a.set) : a.kind === 'alarm' ? `alarm to ${a.mode}` : `alert “${a.text}”`);
function routines() {
  const next = S.sun.sunset;
  return `<section><div class="head"><h1>Routines</h1><button class="btn go" data-act="routine">${icon('plus')}New routine</button></div>
    <p class="soft">${next ? `Sunrise ${clock(S.sun.sunrise)}, sunset ${clock(next)}.` : ''}${S.settings.located ? '' : ' Set your location in Settings to get these right.'} ${served ? 'Routines run while the dashboard server is running.' : 'In this preview, routines run only while the page is open.'}</p>
    <div style="margin-top:14px">${S.routines.map((r) => `<div class="dev">${icon(r.trigger.kind === 'sun' ? 'sun' : r.trigger.kind === 'time' ? 'routines' : S.devices[r.trigger.device]?.type ?? 'alert')}
      <div><div class="nm">${esc(r.name)}</div><div class="small">${esc(whenText(r.trigger))}: ${esc(list(r.actions.map(doText)))}</div><div class="small soft">${esc([r.condition?.alarm ? `Only when the alarm is ${r.condition.alarm === 'off' ? 'off' : `set to ${r.condition.alarm}`}` : '', r.condition?.from ? `${wall(r.condition.from)} to ${wall(r.condition.to)} only` : '', r.lastRun ? `Last ran ${clock(r.lastRun)}, ${day(r.lastRun)}` : 'Not run yet'].filter(Boolean).join(' · '))}</div></div>
      <button class="sw" role="switch" aria-checked="${r.enabled}" aria-label="${esc(r.name)}" data-act="rtoggle" data-id="${r.id}" data-val="${!r.enabled}"><i></i></button>
      <div class="more"><button class="btn" data-act="rrun" data-id="${r.id}">Run now</button><button class="btn" data-act="routine" data-id="${r.id}">Edit</button></div></div>`).join('') || '<p class="soft">No routines yet. Make one to have things happen by themselves.</p>'}</div></section>`;
}

function devicesPage() {
  const q = ui.q.trim().toLowerCase(), found = devs().filter((d) => (!ui.type || d.type === ui.type) && (!q || `${d.name} ${roomName(d.room)} ${TYPE_NAMES[d.type]}`.toLowerCase().includes(q))).sort((a, b) => a.name.localeCompare(b.name));
  const types = Object.keys(TYPE_NAMES).filter((t) => devs().some((d) => d.type === t));
  return `<section><div class="head"><h1>${many(devs().length, 'device')}</h1><button class="btn" data-act="connections">Connections</button>${S.simulated ? `<button class="btn go" data-act="device">${icon('plus')}Add device</button>` : ''}</div>
    <div class="tools"><input id="q" type="search" placeholder="Search by name or room" aria-label="Search devices" value="${esc(ui.q)}" data-ui="q"><select id="ftype" aria-label="Type" data-ui="type"><option value="">All types</option>${types.map((t) => `<option value="${t}" ${ui.type === t ? 'selected' : ''}>${TYPE_NAMES[t]}</option>`).join('')}</select></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:0 44px">${found.map((d) => control(d, { place: true })).join('') || '<p class="soft">Nothing matches that.</p>'}</div></section>`;
}

const PAGES = { home, climate, energy, security, routines, devices: devicesPage };
function render() {
  if (!S) return;
  const w = $('#main').clientWidth - parseFloat(getComputedStyle($('#main')).paddingLeft) * 2;
  width = Math.max(260, Math.floor(innerWidth > 820 ? (w - 44) * 1.6 / 2.6 : w));
  morph($('#top'), `<h1>${esc(S.settings.name)}<div class="small soft" style="font-weight:400;letter-spacing:0;margin-top:4px">${S.weather ? `${deg(S.weather.temp)} outside, ${esc(S.weather.condition.toLowerCase())}` : ''}${S.simulated ? `${S.weather ? '. ' : ''}Sample devices` : ''}</div></h1>
    <button data-act="go" data-id="security">${icon('security')}${{ off: 'Alarm off', arming: 'Arming', armed: `Armed ${S.alarm.mode}`, pending: 'Check alarm', triggered: 'Alarm' }[S.alarm.status]}</button><button class="round" data-act="settings" aria-label="Settings">${icon('gear')}</button>`);
  morph($('#nav'), NAV.map(([k, l]) => `<a href="#${k}" ${ui.view === k ? 'aria-current="page"' : ''}>${icon(k)}${l}</a>`).join(''));
  const banners = [
    offline ? `<div class="banner warning">${icon('alert')}<p>Reconnecting to the dashboard server. What you see may be out of date.</p></div>` : '',
    ...Object.entries(S.sources).filter(([, x]) => !x.on && x.problem).map(([, x]) => `<div class="banner warning">${icon('alert')}<p>${esc(x.problem)}</p><button class="btn" data-act="connections">Fix</button></div>`),
    ...S.alerts.slice(0, 3).map((a) => `<div class="banner ${a.level}" role="${a.level === 'critical' ? 'alert' : 'note'}">${icon('alert')}<p>${esc(a.text)} <span class="small">${clock(a.t)}</span></p><button class="btn sq" data-act="dismiss" data-id="${a.id}" aria-label="Dismiss">${icon('close')}</button></div>`),
  ].join('');
  morph($('#main'), `<div id="banners">${banners}</div><div id="page-${ui.view}">${PAGES[ui.view]()}</div>`);
}

// Update the page in place, so focus, open tables and a slider mid-drag survive.
let held = null;
function morph(el, html) { const t = document.createElement(el.tagName); t.innerHTML = html; same(el, t); }
function same(a, b) {
  const old = [...a.childNodes], now = [...b.childNodes];
  now.forEach((n, i) => {
    const o = old[i];
    if (!o) return a.append(n);
    if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (o.id ?? '') !== (n.id ?? '')) return o.replaceWith(n);
    if (o.nodeType === 3) { if (o.data !== n.data) o.data = n.data; return; }
    if (o === held) return;
    for (const { name } of [...o.attributes]) if (!n.hasAttribute(name) && !(name === 'open' && o.nodeName === 'DETAILS')) o.removeAttribute(name);
    for (const { name, value } of [...n.attributes]) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
    if (o.nodeName === 'INPUT') { if (o.value !== n.value && (o !== document.activeElement || o.type === 'range')) o.value = n.value; return; }
    same(o, n);
    if (o.nodeName === 'SELECT' && o !== document.activeElement) o.value = n.value;
  });
  old.slice(now.length).forEach((o) => o.remove());
}

// ---- toast and dialogs
let toastTimer, undo = null;
function toast(msg, sets = null) {
  undo = sets;
  $('#toast').innerHTML = `<div><span>${esc(msg)}</span>${sets ? '<button data-act="undo">Undo</button>' : '<button data-act="hush" aria-label="Close">OK</button>'}</div>`;
  // A modal dialog covers everything else, so the message moves inside it.
  ($('#dlg').open ? $('#dlg') : document.body).append($('#toast'));
  clearTimeout(toastTimer); toastTimer = setTimeout(hush, sets ? 9000 : 6000);
}
function hush() { $('#toast').textContent = ''; }
let draft = null;
function dialog(html, locked = false) {
  const d = $('#dlg');
  document.body.append($('#toast'));
  d.innerHTML = html;
  d.dataset.locked = locked ? '1' : '';
  if (!d.open) d.showModal();
}
const close = () => { draft = null; document.body.append($('#toast')); $('#dlg').close(); $('#dlg').textContent = ''; };
const foot = (save, del = '') => `<p class="err" role="alert"></p><div class="row"><button class="btn go" style="flex:1">${save}</button><button type="button" class="btn" data-act="close">Cancel</button>${del}</div>`;
const opts = (list, sel) => list.map(([v, l]) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(l)}</option>`).join('');
const byName = (a) => a.sort((x, y) => x.name.localeCompare(y.name)).map((d) => [d.id, `${d.name} (${roomName(d.room)})`]);

function settingsForm() {
  const s = S.settings, pow = byName(devs().filter((d) => d.state.kind === 'power'));
  dialog(`<form data-form="settings"><h2>Settings</h2><label>Name of your home<input id="f-name" value="${esc(s.name)}" maxlength="40" required></label>
    <div class="row"><label>Temperature<select id="f-units">${opts([['auto', 'Match my browser'], ['C', 'Celsius'], ['F', 'Fahrenheit']], s.units)}</select></label><label>Currency<input id="f-cur" value="${esc(s.currency)}" maxlength="4"></label><label>Price per kWh<input id="f-price" type="number" step="any" min="0" value="${s.price}" required></label></div>
    <fieldset><legend>Location</legend><p class="small soft">Used only to work out sunrise and sunset. It stays on this device.</p><div class="row"><label>Latitude<input id="f-lat" type="number" step="any" min="-90" max="90" value="${s.lat}" required></label><label>Longitude<input id="f-lon" type="number" step="any" min="-180" max="180" value="${s.lon}" required></label></div></fieldset>
    ${pow.length ? `<fieldset><legend>Energy</legend><div class="row"><label>Whole-home meter<select id="f-meter">${opts([['', 'Add up the devices'], ...pow], s.meter)}</select></label><label>Solar<select id="f-solar">${opts([['', 'None'], ...pow], s.solar)}</select></label></div></fieldset>` : ''}
    <fieldset><legend>Alarm PIN</legend><div class="row">${S.hasPin ? '<label>Current PIN<input id="f-pin0" type="password" inputmode="numeric" autocomplete="off"></label>' : ''}<label>New PIN<input id="f-pin" type="password" inputmode="numeric" autocomplete="off" placeholder="4 to 8 digits"></label></div>${S.hasPin ? '<label class="ck"><input id="f-nopin" type="checkbox">Remove the PIN</label>' : ''}</fieldset>
    ${foot('Save')}<div class="row"><button type="button" class="btn" data-act="connections">Connections</button>${S.simulated ? `<button type="button" class="btn bad" data-act="reset">Reset sample house</button>` : ''}${S.canSignOut ? '<button type="button" class="btn" data-act="signout">Sign out</button>' : ''}</div></form>`);
}

function connectionsForm() {
  const st = (k) => { const x = S.sources[k]; return !x ? '' : `<p class="small">${x.on ? 'Connected, ' + many(devs().filter((d) => d.source === k).length, 'device') : esc(x.problem || 'Connecting…')}</p>`; };
  const end = (k) => (S.fixed?.includes(k) ? '<p class="small soft">Set in the .env file.</p>' : `<div class="row"><button class="btn go">${S.sources[k] ? 'Replace' : 'Connect'}</button>${S.sources[k] ? `<button type="button" class="btn bad" data-act="disconnect" data-id="${k}">Disconnect</button>` : ''}</div>`);
  const wifi = `<fieldset><legend>Devices on my Wi-Fi</legend>${st('wifi')}<p class="small soft">Free, and needs no accounts. Looks for Google and Nest speakers, Chromecast, Roku, Sonos, Hue, Kasa, Shelly and WLED. If Windows asks, allow access on private networks.</p><button type="button" class="btn go" data-act="scan">Search my Wi-Fi</button>${S.sources.wifi ? '<button type="button" class="btn bad" data-act="disconnect" data-id="wifi">Disconnect all</button>' : ''}</fieldset>`;
  const body = !S.canConnect ? '<p>This page is a preview with sample devices, so it can’t reach your home. Run the dashboard on a computer at home, then open Connections there.</p>' : `${wifi}
    <form data-form="govee"><fieldset><legend>Govee</legend>${st('govee')}<p class="small soft">Free. In the Govee Home app, open Settings, then Apply for API Key.</p><label>API key<input id="c-govee" type="password" autocomplete="off" required></label><label>Temperature unit in the Govee app<select id="c-unit">${opts([['F', 'Fahrenheit'], ['C', 'Celsius']], 'F')}</select></label><p class="err" role="alert"></p>${end('govee')}</fieldset></form>
    <form data-form="homeassistant"><fieldset><legend>Home Assistant</legend>${st('homeassistant')}<p class="small soft">Free software for most other brands. Create a token on your Home Assistant profile page, under Security, Long-lived access tokens.</p><label>Address<input id="c-haurl" type="url" placeholder="http://homeassistant.local:8123" required></label><label>Token<input id="c-hatok" type="password" autocomplete="off" required></label><p class="err" role="alert"></p>${end('homeassistant')}</fieldset></form>`;
  dialog(`<div style="display:grid;gap:16px"><h2>Connections</h2>${body}
    <p class="small soft">SmartThings has charged for outside access since December 2026, so it isn’t offered here. Alexa, Google Home and Apple Home don’t open their devices to dashboards like this one. Add those devices to Home Assistant by brand, or share them by Matter.</p><button class="btn" data-act="close">Close</button></div>`);
}

function foundForm(list) {
  const can = list.filter((x) => x.can), rest = list.filter((x) => !x.can);
  dialog(`<form data-form="found"><h2>${can.length ? `Found ${many(can.length, 'device')} to connect` : 'Nothing to connect yet'}</h2>
    ${can.length ? '' : '<p>Check that this computer is on the same Wi-Fi as your devices, not a guest network, and that Windows Firewall allows Node.js on private networks. Then search again.</p>'}
    ${can.map((x) => (x.pair ? `<div class="row"><div>${esc(x.name)} <span class="soft small">Press the round button on it, then tap Pair</span></div><button type="button" class="btn" data-act="pair" data-id="${esc(x.id)}">Pair</button></div>` : `<label class="ck"><input type="checkbox" name="found" value="${esc(x.id)}" checked>${esc(x.name)} <span class="soft small">${esc(x.what)}</span></label>`)).join('')}
    ${rest.length ? `<details><summary>Also on your Wi-Fi, but can’t be controlled from here (${rest.length})</summary>${rest.map((x) => `<p class="small">${esc(x.name)} <span class="soft">${esc(x.what)}</span></p>`).join('')}</details>` : ''}
    <p class="err" role="alert"></p><div class="row">${can.some((x) => !x.pair) ? '<button class="btn go" style="flex:1">Connect these</button>' : ''}<button type="button" class="btn" data-act="scan">Search again</button><button type="button" class="btn" data-act="close">Close</button></div></form>`);
}

function deviceForm(d) {
  dialog(`<form data-form="device" data-id="${esc(d?.id ?? '')}"><h2>${d ? 'Edit device' : 'Add a sample device'}</h2><label>Name<input id="d-name" value="${esc(d?.name ?? '')}" maxlength="60" required></label>
    ${d ? '' : `<label>Type<select id="d-type">${opts(Object.entries(TYPE_NAMES), 'light')}</select></label>`}<label>Room<select id="d-room">${opts(S.rooms.map((r) => [r.id, r.name]), d?.room ?? ui.room)}</select></label>
    <label>Or put it in a new room<input id="d-new" maxlength="40" placeholder="Room name"></label>${d?.plug ? `<label class="ck"><input id="d-lamp" type="checkbox" ${d.type === 'light' ? 'checked' : ''}>This plug has a lamp on it</label>` : ''}${foot('Save', d && S.simulated ? `<button type="button" class="btn bad" data-act="ddel" data-id="${esc(d.id)}">Remove</button>` : '')}</form>`);
}

const canScene = (d) => ['light', 'switch', 'fan', 'climate', 'cover', 'media'].includes(d.type) || (d.type === 'lock' && d.state.locked);
const ICONS = ['sun', 'lamp', 'film', 'moon', 'door', 'media', 'light', 'spark'];
function sceneForm(s) {
  const on = new Set(s?.sets.map((x) => x.device) ?? []), groups = S.rooms.map((r) => [r, devs().filter((d) => d.room === r.id && canScene(d) && d.available !== false)]).filter(([, l]) => l.length);
  draft = { id: s?.id, icon: s?.icon ?? 'spark' };
  dialog(`<form data-form="scene"><h2>${s ? 'Edit scene' : 'New scene'}</h2><p class="small soft">Saves how the ticked devices are right now. Set them first, then come back here.</p><label>Name<input id="n-name" value="${esc(s?.name ?? '')}" maxlength="60" required></label>
    <div class="icons" role="group" aria-label="Icon">${ICONS.map((i) => `<button type="button" class="pill" aria-pressed="${i === draft.icon}" aria-label="${i}" data-act="icon" data-id="${i}">${icon(i)}</button>`).join('')}</div>
    ${groups.map(([r, l]) => `<fieldset><legend>${esc(r.name)}</legend>${l.map((d) => `<label class="ck"><input type="checkbox" name="dev" value="${esc(d.id)}" ${on.has(d.id) ? 'checked' : ''}>${esc(d.name)} <span class="soft small">${esc(d.type === 'climate' ? `target ${deg(d.state.target)}` : status(d))}</span></label>`).join('')}</fieldset>`).join('')}
    ${foot('Save scene', s ? `<button type="button" class="btn bad" data-act="sdel" data-id="${s.id}">Delete</button>` : '')}</form>`);
}

// Actions are offered as plain choices rather than raw fields.
const CHOICES = {
  light: [['on', 'Turn on', { on: true }], ['b10', 'Dim to 10%', { on: true, brightness: 10 }], ['b40', 'Set to 40%', { on: true, brightness: 40 }], ['b70', 'Set to 70%', { on: true, brightness: 70 }], ['b100', 'Set to 100%', { on: true, brightness: 100 }], ['off', 'Turn off', { on: false }]],
  switch: [['on', 'Turn on', { on: true }], ['off', 'Turn off', { on: false }]], fan: [['on', 'Turn on', { on: true }], ['b30', 'Low', { on: true, speed: 30 }], ['b100', 'High', { on: true, speed: 100 }], ['off', 'Turn off', { on: false }]],
  climate: [...[15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26].map((t) => [`t${t}`, t, { target: t }]), ['heat', 'Mode: heat', { mode: 'heat' }], ['cool', 'Mode: cool', { mode: 'cool' }], ['auto', 'Mode: auto', { mode: 'auto' }], ['off', 'Turn off', { mode: 'off' }]],
  lock: [['lock', 'Lock', { locked: true }], ['unlock', 'Unlock', { locked: false }]], cover: [['open', 'Open', { position: 100 }], ['half', 'Half open', { position: 50 }], ['close', 'Close', { position: 0 }]],
  media: [['play', 'Play', { playing: true }], ['pause', 'Pause', { playing: false }]], vacuum: [['clean', 'Start cleaning', { status: 'cleaning' }], ['dock', 'Send home', { status: 'docked' }]],
};
const choiceOf = (d, set) => CHOICES[d.type].find(([, , s]) => JSON.stringify(Object.entries(s).sort()) === JSON.stringify(Object.entries(set).sort()))?.[0];
function routineForm() {
  const r = draft, t = r.trigger, watch = devs().filter((d) => Object.keys(WATCH[d.type]).length), ctl = devs().filter((d) => CHOICES[d.type]), td = S.devices[t.device];
  const fields = td ? Object.entries(WATCH[td.type]) : [], f = td && WATCH[td.type][t.field];
  const shown = td && t.value != null && isTemp(td, t.field) && F() ? Math.round(t.value * 1.8 + 32) : t.value;
  const trig = t.kind === 'time' ? `<label>Time<input id="t-at" type="time" value="${esc(t.at)}" required></label><div class="days" role="group" aria-label="Days">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button type="button" class="pill" aria-pressed="${t.days.includes(d)}" data-act="rday" data-id="${d}" aria-label="${DAYS[d]}">${DAYS[d].slice(0, 2)}</button>`).join('')}</div>`
    : t.kind === 'sun' ? `<div class="row"><label>Event<select id="t-event">${opts([['sunset', 'Sunset'], ['sunrise', 'Sunrise']], t.event)}</select></label><label>Minutes after (minus for before)<input id="t-off" type="number" min="-180" max="180" value="${t.offset}"></label></div>`
    : `<label>Device<select id="t-dev" data-redraw>${opts(byName(watch), t.device)}</select></label><div class="row">${f?.t === 'bool' ? `<label>When it<select id="t-val">${opts([['true', WORDS[t.field][0]], ['false', WORDS[t.field][1]]], String(t.value))}</select></label>` : `<label>When it goes<select id="t-op">${opts([['above', 'above'], ['below', 'below']], t.op)}</select></label><label>${isTemp(td, t.field) ? `Temperature, °${F() ? 'F' : 'C'}` : 'Value'}<input id="t-num" type="number" step="any" value="${shown}" required></label>`}</div>`;
  const action = (a, i) => { const d = S.devices[a.device]; let two = '';
    if (a.kind === 'scene') two = `<select data-a="${i}" data-f="scene" aria-label="Scene">${opts(S.scenes.map((s) => [s.id, s.name]), a.scene)}</select>`;
    if (a.kind === 'alarm') two = `<select data-a="${i}" data-f="mode" aria-label="Alarm mode">${opts([['home', 'Home'], ['away', 'Away']], a.mode)}</select>`;
    if (a.kind === 'notify') two = `<input data-a="${i}" data-f="text" aria-label="Message" placeholder="Message to show" maxlength="140" value="${esc(a.text)}">`;
    if (a.kind === 'device') { const c = choiceOf(d, a.set); two = `<select data-a="${i}" data-f="device" data-redraw aria-label="Device">${opts(byName([...ctl]), a.device)}</select><select data-a="${i}" data-f="set" aria-label="What to do">${c ? '' : `<option value="keep" selected>${esc(setText(d, a.set))}</option>`}${opts(CHOICES[d.type].map(([k, l]) => [k, typeof l === 'number' ? `Set to ${deg(l)}` : l]), c)}</select>`; }
    return `<div class="row"><select data-a="${i}" data-f="kind" data-redraw aria-label="Action">${opts([...(S.scenes.length ? [['scene', 'Scene']] : []), ...(ctl.length ? [['device', 'Device']] : []), ['alarm', 'Arm alarm'], ['notify', 'Show alert']], a.kind)}</select>${two}<button type="button" class="btn sq" data-act="adel" data-id="${i}" aria-label="Remove action">${icon('close')}</button></div>`; };
  dialog(`<form data-form="routine"><h2>${r.id ? 'Edit routine' : 'New routine'}</h2><label>Name<input id="r-name" value="${esc(r.name)}" maxlength="60" required></label>
    <fieldset><legend>When</legend><select id="t-kind" data-redraw aria-label="Starts">${opts([['time', 'At a time'], ['sun', 'At sunrise or sunset'], ...(watch.length ? [['device', 'When a device changes']] : [])], t.kind)}</select>${trig}</fieldset>
    <fieldset><legend>Only if</legend><div class="row"><label>Alarm is<select id="c-alarm">${opts([['any', 'Anything'], ['off', 'Off'], ['home', 'Home'], ['away', 'Away']], r.condition?.alarm ?? 'any')}</select></label><label>From<input id="c-from" type="time" value="${esc(r.condition?.from ?? '')}"></label><label>Until<input id="c-to" type="time" value="${esc(r.condition?.to ?? '')}"></label></div></fieldset>
    <fieldset><legend>Do this</legend>${r.actions.map(action).join('')}<button type="button" class="btn" data-act="aadd">${icon('plus')}Add an action</button></fieldset>
    ${foot('Save routine', r.id ? `<button type="button" class="btn bad" data-act="rdel" data-id="${r.id}">Delete</button>` : '')}</form>`);
}
const newAction = (kind) => { const d = devs().find((x) => x.type === 'light') ?? devs().find((x) => CHOICES[x.type]); return { scene: { kind, scene: S.scenes[0]?.id }, device: d && { kind, device: d.id, set: CHOICES[d.type][0][2] }, alarm: { kind, mode: 'home' }, notify: { kind, text: '' } }[kind]; };
const watchOf = (d) => { const [field, f] = Object.entries(WATCH[d.type])[0]; return { kind: 'device', device: d.id, field, ...(f.t === 'bool' ? { op: 'is', value: true } : { op: 'below', value: field === 'position' || field === 'battery' ? 20 : isTemp(d, field) ? 16 : 100 }) }; };
// Copy what is on screen into the draft before redrawing or saving.
function readRoutine() {
  const v = (id) => $(`#${id}`)?.value, t = draft.trigger;
  draft.name = v('r-name');
  if (v('t-at') !== undefined) t.at = v('t-at');
  if (v('t-event') !== undefined) { t.event = v('t-event'); t.offset = Number(v('t-off')) || 0; }
  if (v('t-val') !== undefined) t.value = v('t-val') === 'true';
  if (v('t-op') !== undefined) { t.op = v('t-op'); const n = v('t-num') === '' ? NaN : Number(v('t-num')); t.value = isTemp(S.devices[t.device], t.field) && F() ? (n - 32) / 1.8 : n; }
  draft.condition = { alarm: v('c-alarm'), from: v('c-from'), to: v('c-to') };
  for (const el of document.querySelectorAll('#dlg [data-a]')) {
    const i = +el.dataset.a, f = el.dataset.f, a = draft.actions[i];
    if (f === 'kind') { if (a.kind !== el.value) draft.actions[i] = newAction(el.value); }
    else if (draft.actions[i] !== a || a[f] === undefined) continue;
    else if (f === 'device') { if (a.device !== el.value) { a.device = el.value; a.set = CHOICES[S.devices[el.value].type][0][2]; a.fresh = true; } }
    else if (f === 'set') { if (!a.fresh && el.value !== 'keep') a.set = CHOICES[S.devices[a.device].type].find(([k]) => k === el.value)[2]; delete a.fresh; }
    else a[f] = el.value;
  }
  const kind = v('t-kind');
  if (kind !== t.kind) draft.trigger = kind === 'time' ? { kind, at: '07:00', days: [0, 1, 2, 3, 4, 5, 6] } : kind === 'sun' ? { kind, event: 'sunset', offset: 0 } : watchOf(devs().find((d) => d.type === 'contact') ?? devs().find((d) => Object.keys(WATCH[d.type]).length));
  else if (kind === 'device' && v('t-dev') !== t.device) draft.trigger = watchOf(S.devices[v('t-dev')]);
}

async function setAlarm(mode, pin) {
  try {
    const r = await send('alarm.set', { mode, pin });
    if ($('#pin')) close();
    if (r.open?.length) toast(`Armed. Still open: ${list(r.open)}`);
  } catch (e) {
    if (e.message !== 'PIN needed' && !$('#pin')) return toast(e.message);
    if (!$('#pin')) dialog(`<form data-form="pin" data-id="${mode}"><h2>Enter your PIN</h2><label>PIN<input id="pin" type="password" inputmode="numeric" autocomplete="off" required autofocus></label>${foot('Confirm')}</form>`);
    else { $('#dlg .err').textContent = e.message; $('#pin').select(); }
  }
}

// Destructive buttons ask for a second tap.
function sure(el, words) { if (el.dataset.sure) return true; el.dataset.sure = 1; const was = el.innerHTML; el.textContent = words; setTimeout(() => { if (el.isConnected) { delete el.dataset.sure; el.innerHTML = was; } }, 4000); return false; }

const ACTS = {
  go: (e) => { location.hash = e.dataset.id; },
  floor: (e) => { ui.floor = e.dataset.id; ui.room = ''; render(); },
  room: (e) => { ui.room = e.dataset.id; render(); if (innerWidth <= 820) $('.panel').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); },
  range: (e) => { ui.range = e.dataset.id; render(); },
  set: (e) => act('set', { id: e.dataset.id, set: { [e.dataset.key]: JSON.parse(e.dataset.val) } }),
  unlock: (e) => { const id = e.dataset.id; if (ui.confirm === id) { ui.confirm = ''; act('set', { id, set: { locked: false } }); } else { ui.confirm = id; render(); setTimeout(() => { if (ui.confirm === id) { ui.confirm = ''; render(); } }, 4000); } },
  warm: (e) => { const d = S.devices[e.dataset.id], by = +e.dataset.by, t = F() ? (Math.round(d.state.target * 1.8 + 32) + by - 32) / 1.8 : Math.round(d.state.target * 2) / 2 + by / 2; act('set', { id: d.id, set: { target: Math.min(32, Math.max(5, Math.round(t * 100) / 100)) } }); },
  alloff: () => act('batch', { sets: devs().filter((d) => d.type === 'light' && d.state.on && d.available !== false).map((d) => ({ device: d.id, set: { on: false } })) }, (r) => (r.failed.length ? `Could not reach ${list(r.failed)}` : 'All lights off')),
  roomlights: (e) => { const on = e.dataset.val === 'true'; act('batch', { sets: devs().filter((d) => d.type === 'light' && d.room === ui.room && d.available !== false).map((d) => ({ device: d.id, set: { on } })) }, (r) => (r.failed.length ? `Could not reach ${list(r.failed)}` : `Lights ${on ? 'on' : 'off'}`)); },
  apply: (e) => act('scene.apply', { id: e.dataset.id }, (r) => (r.failed.length ? `Could not reach ${list(r.failed)}` : `${S.scenes.find((s) => s.id === e.dataset.id)?.name} is on`)),
  undo: () => { const sets = undo; hush(); act('batch', { sets }, () => 'Put back').then(() => { undo = null; hush(); }); }, hush,
  dismiss: (e) => act('alert.dismiss', { id: e.dataset.id }),
  alarm: (e) => setAlarm(e.dataset.id),
  rtoggle: (e) => act('routine.toggle', { id: e.dataset.id, enabled: e.dataset.val === 'true' }), rrun: (e) => act('routine.run', { id: e.dataset.id }, 'Routine ran'),
  settings: settingsForm, connections: connectionsForm, close,
  device: (e) => deviceForm(S.devices[e.dataset.id]), scene: (e) => sceneForm(S.scenes.find((s) => s.id === e.dataset.id)),
  icon: (e) => { draft.icon = e.dataset.id; for (const b of document.querySelectorAll('.icons .pill')) b.setAttribute('aria-pressed', b === e); },
  routine: (e) => { const r = S.routines.find((x) => x.id === e.dataset.id); draft = r ? structuredClone(r) : { name: '', trigger: { kind: 'time', at: '07:00', days: [0, 1, 2, 3, 4, 5, 6] }, condition: null, actions: [newAction(S.scenes.length ? 'scene' : 'notify')] }; routineForm(); },
  rday: (e) => { readRoutine(); const t = draft.trigger, d = +e.dataset.id; t.days = t.days.includes(d) ? t.days.filter((x) => x !== d) : [...t.days, d].sort(); routineForm(); },
  aadd: () => { readRoutine(); draft.actions.push(newAction(devs().some((d) => CHOICES[d.type]) ? 'device' : 'notify')); routineForm(); }, adel: (e) => { readRoutine(); draft.actions.splice(+e.dataset.id, 1); routineForm(); },
  rdel: (e) => sure(e, 'Tap to delete') && formSend('routine.delete', { id: e.dataset.id }, 'Routine deleted'), sdel: (e) => sure(e, 'Tap to delete') && formSend('scene.delete', { id: e.dataset.id }, 'Scene deleted'),
  ddel: (e) => sure(e, 'Tap to remove') && formSend('device.delete', { id: e.dataset.id }, 'Device removed'), reset: (e) => sure(e, 'Tap to reset everything') && formSend('reset', {}, 'Sample house reset'),
  disconnect: (e) => sure(e, 'Tap to disconnect') && post('api/connect', { kind: e.dataset.id, remove: true }).then(() => { close(); toast('Disconnected'); }, (x) => toast(x.message)),
  async scan() {
    dialog('<h2>Searching your Wi-Fi…</h2><p class="soft" style="margin-top:8px">This takes about five seconds.</p>');
    try { foundForm((await post('api/scan', {})).found); } catch (e) { close(); toast(e.message); }
  },
  async pair(e) { try { await post('api/wifi', { pair: e.dataset.id }); close(); toast('Hue bridge connected'); location.hash = 'home'; } catch (x) { $('#dlg .err').textContent = x.message; } },
  signout: () => post('api/logout', {}).then(() => { events.close(); S = null; login(); }),
  camera: (e) => { const d = S.devices[e.dataset.id]; dialog(`<div style="display:grid;gap:14px"><h2>${esc(d.name)}</h2><img alt="Latest picture from ${esc(d.name)}" style="width:100%;border-radius:10px" src="api/camera/${encodeURIComponent(d.id)}?t=${Date.now()}"><div class="row"><button class="btn go" data-act="camera" data-id="${esc(d.id)}">Refresh</button><button class="btn" data-act="close">Close</button></div></div>`); },
};
async function formSend(op, args, done, form = $('#dlg')) {
  try { await send(op, args); close(); toast(done); } catch (e) { const x = $('.err', form); if (x) x.textContent = e.message; else toast(e.message); }
}
const FORMS = {
  async login(f) { try { await post('api/login', { password: $('#pw').value }); close(); connect(); } catch (e) { $('.err', f).textContent = e.message; } },
  settings(f) {
    const v = (i) => $(`#f-${i}`)?.value, s = S.settings, pin = $('#f-nopin')?.checked ? '' : v('pin') || undefined;
    formSend('settings.save', { settings: { name: v('name'), units: v('units'), currency: v('cur'), price: Number(v('price')), lat: Number(v('lat')), lon: Number(v('lon')), meter: v('meter') ?? s.meter, solar: v('solar') ?? s.solar }, ...(pin === undefined ? {} : { pin, currentPin: v('pin0') }) }, 'Settings saved', f);
  },
  async device(f) {
    try { const extra = $('#d-new').value.trim(), room = extra ? (await send('room.add', { name: extra })).id : $('#d-room').value; await formSend('device.save', { device: { id: f.dataset.id || undefined, name: $('#d-name').value, type: $('#d-type')?.value, room, lamp: $('#d-lamp')?.checked } }, 'Saved', f); }
    catch (e) { $('.err', f).textContent = e.message; }
  },
  scene: (f) => formSend('scene.capture', { id: draft.id, name: $('#n-name').value, icon: draft.icon, devices: [...f.querySelectorAll('[name=dev]:checked')].map((x) => x.value) }, 'Scene saved', f),
  routine(f) { readRoutine(); formSend('routine.save', { routine: draft }, 'Routine saved', f); },
  pin: (f) => setAlarm(f.dataset.id, $('#pin').value),
  async found(f) { try { await post('api/wifi', { ids: [...f.querySelectorAll('[name=found]:checked')].map((x) => x.value) }); close(); toast('Connecting to your devices'); location.hash = 'home'; } catch (e) { $('.err', f).textContent = e.message; } },
  govee: (f) => joinUp(f, { kind: 'govee', key: $('#c-govee').value, unit: $('#c-unit').value }),
  homeassistant: (f) => joinUp(f, { kind: 'homeassistant', url: $('#c-haurl').value, token: $('#c-hatok').value }),
};
async function joinUp(f, body) { try { await post('api/connect', body); close(); toast('Connecting to your devices'); location.hash = 'home'; } catch (e) { $('.err', f).textContent = e.message; } }

document.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el) ACTS[el.dataset.act]?.(el); });
document.addEventListener('submit', (e) => { e.preventDefault(); FORMS[e.target.dataset.form]?.(e.target); });
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.type === 'range' && el.dataset.key) { held = null; act('set', { id: el.dataset.id, set: { [el.dataset.key]: Number(el.value) } }); }
  else if (el.type === 'color' && el.dataset.key) act('set', { id: el.dataset.id, set: { rgb: parseInt(el.value.slice(1), 16) } });
  else if (el.dataset.redraw !== undefined) { const id = el.id; readRoutine(); routineForm(); if (id) $(`#${id}`)?.focus(); }
});
document.addEventListener('input', (e) => { const el = e.target; if (el.type === 'range') el.style.setProperty('--v', `${(el.value - el.min) / (el.max - el.min) * 100}%`); if (el.dataset.ui) { ui[el.dataset.ui] = el.value; render(); } });
document.addEventListener('pointerdown', (e) => { if (e.target.type === 'range') held = e.target; });
for (const x of ['pointerup', 'pointercancel']) document.addEventListener(x, () => { held = null; });
$('#dlg').addEventListener('cancel', (e) => { e.preventDefault(); if (!$('#dlg').dataset.locked) close(); });

const tip = $('#tip');
function showTip(el, x, y) { if (!el) { tip.hidden = true; return; } tip.textContent = el.dataset.tip; tip.hidden = false; const w = tip.offsetWidth; tip.style.left = `${Math.min(innerWidth - w - 8, Math.max(8, x - w / 2))}px`; tip.style.top = `${Math.max(8, y - tip.offsetHeight - 16)}px`; }
document.addEventListener('pointermove', (e) => showTip(e.target.closest?.('[data-tip]'), e.clientX, e.clientY));
document.addEventListener('focusin', (e) => { const el = e.target.closest?.('[data-tip]'); if (el) { const b = el.getBoundingClientRect(); showTip(el, b.x + b.width / 2, b.y + 30); } else tip.hidden = true; });

function route() { const v = location.hash.slice(1); ui.view = PAGES[v] ? v : 'home'; tip.hidden = true; scrollTo(0, 0); render(); }
addEventListener('hashchange', route);
let sized; addEventListener('resize', () => { clearTimeout(sized); sized = setTimeout(render, 100); });
setInterval(() => { if (S?.alarm.until > Date.now() - 2000) render(); }, 1000);
route();
start();
