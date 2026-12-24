// The home itself: devices, scenes, routines, alarm, energy. No I/O and no
// DOM, so the same file runs in the Node server and in the browser preview.
// `drivers` (Govee, Home Assistant) carry commands to real
// hardware; with none the devices are simulated here.

const MIN = 60_000, HOUR = 3_600_000;
const MAX_LOG = 300, MAX_HOURS = 24 * 31;
const EXIT_DELAY = 30_000, ENTRY_DELAY = 30_000;
const MAX_RUNS_PER_MINUTE = 10;

const bool = { t: 'bool' };
const num = (min, max) => ({ t: 'num', min, max });
const pick = (...of) => ({ t: 'enum', of });

// Every field a command may set, by device type. Anything else is refused.
export const FIELDS = {
  light: { on: bool, brightness: num(1, 100), kelvin: num(2200, 6500), rgb: num(0, 0xffffff) },
  switch: { on: bool },
  fan: { on: bool, speed: num(1, 100) },
  climate: { mode: pick('off', 'heat', 'cool', 'auto'), target: num(5, 32) },
  lock: { locked: bool },
  cover: { position: num(0, 100) },
  media: { playing: bool, volume: num(0, 100), skip: pick('next', 'previous') },
  vacuum: { status: pick('cleaning', 'docked') },
  contact: {}, motion: {}, leak: {}, smoke: {}, sensor: {}, camera: {},
};
// Sensors can only be "commanded" in the simulated house, to try things out.
const SIM_FIELDS = { contact: { open: bool }, motion: { motion: bool }, leak: { wet: bool }, smoke: { alarm: bool } };
// What a routine can watch.
export const WATCH = {
  light: { on: bool }, switch: { on: bool }, fan: { on: bool },
  climate: { current: num(-30, 60) }, lock: { locked: bool }, cover: { position: num(0, 100) },
  media: { playing: bool }, vacuum: { battery: num(0, 100) },
  contact: { open: bool }, motion: { motion: bool }, leak: { wet: bool }, smoke: { alarm: bool },
  sensor: { value: num(-1e6, 1e6) }, camera: {},
};
const DEFAULT_STATE = {
  light: { on: false, brightness: 80, kelvin: 2700 }, switch: { on: false }, fan: { on: false, speed: 50 },
  climate: { mode: 'heat', target: 20, current: 19.5, humidity: 45, action: 'idle' }, lock: { locked: true },
  cover: { position: 100 }, media: { playing: false, volume: 30, title: '', artist: '' },
  vacuum: { status: 'docked', battery: 100 }, contact: { open: false }, motion: { motion: false },
  leak: { wet: false }, smoke: { alarm: false }, sensor: { value: 20, unit: '°C', kind: 'temperature' }, camera: {},
};
const OPS = ['set', 'batch', 'scene.apply', 'scene.save', 'scene.capture', 'scene.delete', 'routine.save', 'routine.delete',
  'routine.toggle', 'routine.run', 'alarm.set', 'device.save', 'device.delete', 'room.add', 'room.delete', 'settings.save', 'alert.dismiss', 'reset'];

export class HomeError extends Error {}
const fail = (m) => { throw new HomeError(m); };
const own = (o, k) => o != null && Object.hasOwn(o, k);
const uid = () => Math.random().toString(36).slice(2, 10);
const round = (n, p = 1) => Math.round(n * 10 ** p) / 10 ** p;
const text = (v, what, max = 60) => {
  if (typeof v !== 'string' || !v.trim()) fail(`${what} is required`);
  return v.trim().slice(0, max);
};
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const hhmm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export function checkFields(schema, patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) fail('Nothing to set');
  const out = {};
  for (const [k, v] of Object.entries(patch)) {
    if (!own(schema, k)) fail(`This device has no "${k}" control`);
    const f = schema[k];
    if (f.t === 'bool' && typeof v !== 'boolean') fail(`${k} must be true or false`);
    if (f.t === 'num' && (typeof v !== 'number' || !(v >= f.min && v <= f.max))) fail(`${k} must be from ${f.min} to ${f.max}`);
    if (f.t === 'enum' && !f.of.includes(v)) fail(`${k} must be one of ${f.of.join(', ')}`);
    out[k] = v;
  }
  if (!Object.keys(out).length) fail('Nothing to set');
  return out;
}

// Sunrise and sunset for a local calendar day (NOAA approximation, ~2 min).
export function sunTimes(day, lat, lon) {
  const y = day.getFullYear(), m = day.getMonth(), d = day.getDate(), rad = Math.PI / 180;
  const n = Math.round((Date.UTC(y, m, d) - Date.UTC(y, 0, 1)) / 864e5);
  const g = (2 * Math.PI / 365) * n;
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g)
    - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const c = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec);
  if (c > 1 || c < -1) return { sunrise: null, sunset: null }; // polar night or day
  const ha = Math.acos(c) / rad, at = (min) => Date.UTC(y, m, d) + min * MIN;
  return { sunrise: at(720 - 4 * (lon + ha) - eq), sunset: at(720 - 4 * (lon - ha) - eq) };
}

export const wattsOf = (d) => (d.available === false ? 0 : d.type === 'sensor' ? (d.state.kind === 'power' ? d.state.value ?? 0 : 0) : d.state.watts ?? 0);

export class Home {
  constructor({ saved = null, seed = null, drivers = null, now = () => Date.now(), random = Math.random } = {}) {
    this.drivers = drivers;
    this.now = now;
    this.random = random;
    this.seed = seed;
    this.listeners = new Set();
    this.runs = new Map();
    this.badPins = { count: 0, until: 0 };
    this.load(saved ?? seed?.(now()) ?? {});
  }

  load(s) {
    const lon = -new Date(new Date(this.now()).getFullYear(), 0, 1).getTimezoneOffset() / 4;
    this.settings = { name: 'Buttercup', lat: 40, lon, located: false, price: 0.17, currency: '$', units: 'auto', meter: '', solar: '', ...s.settings };
    this.pin = s.pin ?? '';
    this.rooms = s.rooms ?? [];
    this.devices = new Map((s.devices ?? []).map((d) => [d.id, d]));
    this.scenes = s.scenes ?? [];
    this.routines = s.routines ?? [];
    this.alarm = s.alarm ?? { mode: 'off', status: 'off', until: 0, cause: '' };
    this.alerts = s.alerts ?? [];
    this.log = s.log ?? [];
    this.hours = s.hours ?? [];
    this.weather = s.weather ?? null;
    this.places = s.places ?? {}; // names and rooms chosen here for real devices
    this.ownRooms = s.ownRooms ?? [];
    this.sourceRooms = {};
    this.sources = Object.fromEntries(Object.keys(this.drivers ?? {}).map((k) => [k, { on: false, problem: '' }]));
    this.last = this.now();
    this.dirty = {};
    this.dirtyDevices = new Set();
    if (!this.drivers) for (const d of this.devices.values()) this.simPower(d);
  }

  toJSON() { // for storage
    const { settings, pin, rooms, scenes, routines, alarm, alerts, log, hours, weather, places, ownRooms } = this;
    return { v: 1, settings, pin, rooms, places, ownRooms, devices: this.drivers ? [] : [...this.devices.values()], scenes, routines, alarm, alerts, log, hours, weather };
  }

  snapshot() { // for clients: never the PIN
    const { settings, rooms, scenes, routines, alarm, alerts, log, hours, weather, sources } = this;
    return { settings, rooms, scenes, routines, alarm, alerts, log, hours, weather, sources, hasPin: !!this.pin,
      simulated: !this.drivers, sun: this.sun(), devices: Object.fromEntries(this.devices) };
  }

  sun() { return sunTimes(new Date(this.now()), this.settings.lat, this.settings.lon); }

  // ---- change tracking: listeners get small patches, not the whole home
  touch(...keys) { for (const k of keys) this.dirty[k] = true; }
  onPatch(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  flush() {
    const patch = {};
    for (const k of Object.keys(this.dirty)) {
      if (k === 'hour') patch.hour = this.hours.at(-1);
      else if (k === 'hasPin') patch.hasPin = !!this.pin;
      else patch[k] = this[k];
    }
    if (this.dirty.settings) patch.sun = this.sun();
    if (this.dirtyDevices.size) patch.devices = Object.fromEntries([...this.dirtyDevices].map((id) => [id, this.devices.get(id) ?? null]));
    this.dirty = {};
    this.dirtyDevices.clear();
    if (Object.keys(patch).length) for (const fn of this.listeners) fn(patch);
    return patch;
  }

  note(kind, msg, who = '') {
    this.log.unshift({ id: uid(), t: this.now(), kind, text: msg, who });
    this.log.length = Math.min(this.log.length, MAX_LOG);
    this.touch('log');
  }
  alert(level, msg) {
    this.alerts.unshift({ id: uid(), t: this.now(), level, text: msg });
    this.alerts.length = Math.min(this.alerts.length, 20);
    this.note('alert', msg);
    this.touch('alerts');
  }

  // ---- commands
  async dispatch(op, args = {}, who = 'You') {
    if (!OPS.includes(op)) fail('Unknown request');
    if (!args || typeof args !== 'object') fail('Bad request');
    try { return (await this['op_' + op.replace('.', '_')](args, who)) ?? {}; }
    finally { this.flush(); }
  }

  device(id) { return this.devices.get(id) ?? fail('That device no longer exists'); }
  schema(d) { return this.drivers ? FIELDS[d.type] : { ...FIELDS[d.type], ...SIM_FIELDS[d.type] }; }

  async command(d, patch, who) {
    patch = checkFields(this.schema(d), patch);
    if (d.available === false) fail(`${d.name} is offline`);
    // A lamp on a smart plug is only ever on or off.
    if (d.type === 'light' && d.state.dimmable === false && patch.on !== false) patch = { on: true };
    if (patch.rgb !== undefined && patch.on === undefined) patch.on = true;
    if (patch.brightness !== undefined && patch.on === undefined) patch.on = true;
    if (patch.speed !== undefined && patch.on === undefined) patch.on = true;
    this.note('device', describe(d, patch), who);
    if (this.drivers) return this.drivers[d.source].send(d, patch);
    this.apply(d, simulate(d, patch));
  }

  // Record a new state, then let the alarm and the routines react to it.
  apply(d, patch) {
    const before = { ...d.state };
    Object.assign(d.state, patch);
    if (!this.drivers) this.simPower(d);
    this.dirtyDevices.add(d.id);
    this.react(d, before);
  }

  react(d, before) {
    const s = d.state, rose = (k) => s[k] === true && before[k] === false;
    if (rose('alarm')) this.alert('critical', `Smoke detected: ${d.name}`);
    if (rose('wet')) this.alert('critical', `Water detected: ${d.name}`);
    if (this.alarm.status === 'armed' && (rose('open') || (this.alarm.mode === 'away' && rose('motion')) || (before.locked === true && s.locked === false && this.alarm.mode === 'home'))) {
      const what = rose('open') ? 'opened' : rose('motion') ? 'saw movement' : 'was unlocked';
      this.alarm = { ...this.alarm, status: 'pending', until: this.now() + ENTRY_DELAY, cause: `${d.name} ${what}` };
      this.note('alarm', `${d.name} ${what} while armed`);
      this.touch('alarm');
    }
    for (const r of this.routines) {
      const t = r.trigger;
      if (!r.enabled || t.kind !== 'device' || t.device !== d.id) continue;
      if (before[t.field] == null || s[t.field] == null) continue; // first reading, not a change
      if (matches(t, s[t.field]) && !matches(t, before[t.field])) this.run(r);
    }
  }

  allowed(c, now = new Date(this.now())) {
    if (!c) return true;
    if (c.alarm && c.alarm !== 'any' && c.alarm !== this.alarm.mode) return false;
    if (c.from && c.to) {
      const t = hhmm(now);
      if (c.from <= c.to ? !(t >= c.from && t < c.to) : !(t >= c.from || t < c.to)) return false;
    }
    return true;
  }

  async run(r, { force = false } = {}) {
    if (!force && !this.allowed(r.condition)) return false;
    // Two routines can set each other off for ever; stop that rather than flicker.
    const recent = (this.runs.get(r.id) ?? []).filter((t) => t > this.now() - MIN);
    if (recent.length >= MAX_RUNS_PER_MINUTE) {
      r.enabled = false;
      this.touch('routines');
      this.alert('warning', `"${r.name}" ran ${MAX_RUNS_PER_MINUTE} times in a minute, so it was turned off`);
      return false;
    }
    this.runs.set(r.id, [...recent, this.now()]);
    r.lastRun = this.now();
    this.touch('routines');
    this.note('routine', `${r.name} ran`);
    const problems = [];
    for (const a of r.actions) {
      try {
        if (a.kind === 'scene') await this.op_scene_apply({ id: a.scene }, r.name);
        else if (a.kind === 'device') await this.command(this.device(a.device), a.set, r.name);
        else if (a.kind === 'alarm') this.arm(a.mode, r.name);
        else if (a.kind === 'notify') this.alert('info', a.text);
      } catch (e) { problems.push(e.message); }
    }
    if (problems.length) this.alert('warning', `${r.name}: ${problems.join('; ')}`);
    this.flush();
    return true;
  }

  async op_set({ id, set }, who) { await this.command(this.device(id), set, who); }

  async op_batch({ sets }, who) {
    if (!Array.isArray(sets) || sets.length > 500) fail('Bad request');
    const undo = [], failed = [];
    for (const { device, set } of sets) {
      const d = this.devices.get(device);
      if (!d) { failed.push('a removed device'); continue; }
      const before = {};
      for (const k of Object.keys(set ?? {})) if (k !== 'skip' && k in d.state && d.state[k] != null) before[k] = d.state[k];
      if (d.type === 'light' || d.type === 'fan') before.on = d.state.on;
      try {
        await this.command(d, set, who);
        // Undo never unlocks a door by itself.
        if (!('locked' in before) && Object.keys(before).length) undo.push({ device, set: before });
      } catch (e) { failed.push(d.name); }
    }
    return { undo, failed };
  }

  // ---- scenes
  scene(id) { return this.scenes.find((s) => s.id === id) ?? fail('That scene no longer exists'); }
  async op_scene_apply({ id }, who) {
    const s = this.scene(id);
    this.note('scene', `${s.name} scene turned on`, who);
    const r = await this.op_batch({ sets: s.sets }, s.name);
    if (r.failed.length) this.note('scene', `${s.name} could not reach: ${r.failed.join(', ')}`);
    return r;
  }
  cleanSets(sets) {
    if (!Array.isArray(sets) || !sets.length) fail('Choose at least one device');
    return sets.map(({ device, set }) => ({ device, set: checkFields(FIELDS[this.device(device).type], set) }));
  }
  op_scene_save({ scene }) {
    if (!scene) fail('Bad request');
    const old = scene.id ? this.scene(scene.id) : null;
    const s = { id: old?.id ?? uid(), name: text(scene.name, 'A name'), icon: String(scene.icon ?? 'spark').slice(0, 20), sets: this.cleanSets(scene.sets) };
    if (old) this.scenes[this.scenes.indexOf(old)] = s; else this.scenes.push(s);
    this.touch('scenes');
    return { id: s.id };
  }
  // Save how the chosen devices are right now.
  op_scene_capture({ id, name, icon, devices }) {
    if (!Array.isArray(devices)) fail('Choose at least one device');
    const sets = devices.map((x) => { const d = this.device(x); return { device: x, set: capture(d) }; }).filter((x) => x.set);
    return this.op_scene_save({ scene: { id, name, icon, sets } });
  }
  op_scene_delete({ id }) {
    const s = this.scene(id), used = this.routines.find((r) => r.actions.some((a) => a.scene === id));
    if (used) fail(`"${used.name}" uses this scene. Change that routine first.`);
    this.scenes.splice(this.scenes.indexOf(s), 1);
    this.touch('scenes');
  }

  // ---- routines
  routine(id) { return this.routines.find((r) => r.id === id) ?? fail('That routine no longer exists'); }
  op_routine_save({ routine: r }) {
    if (!r) fail('Bad request');
    const old = r.id ? this.routine(r.id) : null, t = r.trigger ?? {};
    let trigger;
    if (t.kind === 'time') {
      if (!TIME.test(t.at)) fail('Choose a time');
      const days = [...new Set(t.days ?? [])].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort();
      if (!days.length) fail('Choose at least one day');
      trigger = { kind: 'time', at: t.at, days };
    } else if (t.kind === 'sun') {
      if (!['sunrise', 'sunset'].includes(t.event)) fail('Choose sunrise or sunset');
      const offset = Number(t.offset) || 0;
      if (Math.abs(offset) > 180) fail('Keep the offset within 180 minutes');
      trigger = { kind: 'sun', event: t.event, offset: Math.round(offset) };
    } else if (t.kind === 'device') {
      const d = this.device(t.device), f = own(WATCH[d.type], t.field) ? WATCH[d.type][t.field] : fail('Choose what to watch');
      if (f.t === 'bool' ? t.op !== 'is' || typeof t.value !== 'boolean' : !['above', 'below'].includes(t.op) || !Number.isFinite(t.value)) fail('Choose when it should run');
      trigger = { kind: 'device', device: d.id, field: t.field, op: t.op, value: t.value };
    } else fail('Choose what starts this routine');

    const c = r.condition ?? {}, condition = {};
    if (['off', 'home', 'away'].includes(c.alarm)) condition.alarm = c.alarm;
    if (c.from || c.to) {
      if (!TIME.test(c.from) || !TIME.test(c.to)) fail('Give both a start and an end time');
      Object.assign(condition, { from: c.from, to: c.to });
    }
    if (!Array.isArray(r.actions) || !r.actions.length) fail('Add at least one action');
    const actions = r.actions.map((a) => {
      if (a.kind === 'scene') return { kind: 'scene', scene: this.scene(a.scene).id };
      if (a.kind === 'device') return { kind: 'device', ...this.cleanSets([a])[0] };
      // A routine may arm the alarm but never disarm it: that would sidestep the PIN.
      if (a.kind === 'alarm') return { kind: 'alarm', mode: ['home', 'away'].includes(a.mode) ? a.mode : fail('A routine can only arm the alarm') };
      if (a.kind === 'notify') return { kind: 'notify', text: text(a.text, 'A message', 140) };
      return fail('Unknown action');
    });
    const out = { id: old?.id ?? uid(), name: text(r.name, 'A name'), enabled: old?.enabled ?? true, trigger, condition: Object.keys(condition).length ? condition : null, actions, lastRun: old?.lastRun ?? 0 };
    if (old) this.routines[this.routines.indexOf(old)] = out; else this.routines.push(out);
    this.touch('routines');
    return { id: out.id };
  }
  op_routine_delete({ id }) { this.routines.splice(this.routines.indexOf(this.routine(id)), 1); this.touch('routines'); }
  op_routine_toggle({ id, enabled }) { this.routine(id).enabled = !!enabled; this.touch('routines'); }
  async op_routine_run({ id }) { await this.run(this.routine(id), { force: true }); }

  // ---- alarm
  checkPin(pin) {
    if (!this.pin) return;
    if (this.now() < this.badPins.until) fail('Too many wrong PINs. Try again in a minute.');
    if (!pin) fail('PIN needed');
    if (String(pin) === this.pin) { this.badPins.count = 0; return; }
    if (++this.badPins.count >= 5) this.badPins = { count: 0, until: this.now() + MIN };
    this.note('alarm', 'Wrong PIN entered');
    fail('That PIN is not right');
  }
  arm(mode, who) {
    const wait = mode === 'away';
    this.alarm = { mode, status: wait ? 'arming' : 'armed', until: wait ? this.now() + EXIT_DELAY : 0, cause: '' };
    this.note('alarm', `Alarm set to ${mode}`, who);
    this.touch('alarm');
    return { open: [...this.devices.values()].filter((d) => d.type === 'contact' && d.state.open).map((d) => d.name) };
  }
  op_alarm_set({ mode, pin }, who) {
    if (mode === 'home' || mode === 'away') {
      // Stepping down from away, or silencing a countdown, needs the PIN too.
      if (this.alarm.mode === 'away' && mode === 'home' || ['pending', 'triggered'].includes(this.alarm.status)) this.checkPin(pin);
      return this.arm(mode, who);
    }
    if (mode !== 'off') fail('Unknown alarm mode');
    if (this.alarm.mode !== 'off') this.checkPin(pin);
    this.alarm = { mode: 'off', status: 'off', until: 0, cause: '' };
    this.note('alarm', 'Alarm turned off', who);
    this.touch('alarm');
  }
  op_alert_dismiss({ id }) { this.alerts = id ? this.alerts.filter((a) => a.id !== id) : []; this.touch('alerts'); }

  // ---- set-up
  op_device_save({ device: x }) {
    if (!x) fail('Bad request');
    if (this.drivers) return this.placeDevice(x);
    const old = x.id ? this.device(x.id) : null;
    const type = old?.type ?? (own(FIELDS, x.type) ? x.type : fail('Choose a type'));
    if (!this.rooms.some((r) => r.id === x.room)) fail('Choose a room');
    const d = old ?? { id: uid(), type, state: { ...DEFAULT_STATE[type] }, rated: { switch: 60, light: 9 }[type] };
    d.name = text(x.name, 'A name');
    d.room = x.room;
    this.devices.set(d.id, d);
    this.simPower(d);
    this.dirtyDevices.add(d.id);
    return { id: d.id };
  }
  // Real devices keep their own name and room unless you choose others here.
  placeDevice(x) {
    const d = this.device(x.id);
    if (!this.rooms.some((r) => r.id === x.room)) fail('Choose a room');
    const { name, room } = this.places[d.id] = { name: text(x.name, 'A name'), room: x.room, ...(typeof x.lamp === 'boolean' && d.plug ? { lamp: x.lamp } : {}) };
    Object.assign(d, { name, room });
    this.asLamp(d);
    this.dirtyDevices.add(d.id);
    this.touch('places');
    this.mergeRooms();
    return { id: d.id };
  }
  op_room_add({ name }) {
    name = text(name, 'A name', 40);
    const old = this.rooms.find((r) => r.name.toLowerCase() === name.toLowerCase());
    if (old) return { id: old.id };
    const r = { id: `own-${uid()}`, name };
    if (this.drivers) { this.ownRooms.push(r); this.mergeRooms(); } else { this.rooms.push({ ...r, floor: 'Added rooms' }); this.touch('rooms'); }
    return { id: r.id };
  }
  op_room_delete({ id }) {
    if (!id?.startsWith?.('own-')) fail('Only rooms added here can be removed');
    if ([...this.devices.values()].some((d) => d.room === id)) fail('Move its devices to another room first');
    this.ownRooms = this.ownRooms.filter((r) => r.id !== id);
    if (this.drivers) this.mergeRooms(); else { this.rooms = this.rooms.filter((r) => r.id !== id); this.touch('rooms'); }
  }
  op_device_delete({ id }) {
    if (this.drivers) fail('Remove it in the app it came from');
    const d = this.device(id);
    const used = this.routines.find((r) => r.trigger.device === id || r.actions.some((a) => a.device === id));
    if (used) fail(`"${used.name}" uses this device. Change that routine first.`);
    this.devices.delete(id);
    this.scenes = this.scenes.map((s) => ({ ...s, sets: s.sets.filter((x) => x.device !== id) }));
    this.dirtyDevices.add(id);
    this.touch('scenes');
    this.note('device', `${d.name} removed`);
  }
  op_settings_save({ settings: s, pin, currentPin }) {
    if (!s) fail('Bad request');
    const n = (v, min, max, what) => (typeof v === 'number' && v >= min && v <= max ? v : fail(`${what} must be from ${min} to ${max}`));
    const power = (id) => (this.devices.get(id)?.state.kind === 'power' ? id : '');
    const next = {
      name: text(s.name, 'A name', 40), lat: n(s.lat, -90, 90, 'Latitude'), lon: n(s.lon, -180, 180, 'Longitude'),
      located: this.settings.located || s.lat !== this.settings.lat || s.lon !== this.settings.lon,
      price: n(s.price, 0, 1000, 'Price'), currency: String(s.currency ?? '').trim().slice(0, 4) || '$',
      units: ['auto', 'C', 'F'].includes(s.units) ? s.units : 'auto', meter: power(s.meter), solar: power(s.solar),
    };
    if (pin !== undefined) {
      if (pin && !/^\d{4,8}$/.test(pin)) fail('Use 4 to 8 digits for the PIN');
      this.checkPin(currentPin);
      this.pin = pin;
    }
    this.settings = next;
    this.touch('settings', 'hasPin');
  }
  op_reset() {
    if (this.drivers) fail('Only the simulated home can be reset');
    this.checkPin();
    this.load(this.seed(this.now()));
    for (const fn of this.listeners) fn({ reset: this.snapshot() });
  }

  // ---- readings arriving from drivers
  setRooms(source, rooms) { this.sourceRooms[source] = rooms; this.mergeRooms(); }
  // Services each have their own idea of "Kitchen": show it once.
  mergeRooms() {
    const byName = new Map(), alias = new Map();
    for (const r of [...this.ownRooms, ...Object.values(this.sourceRooms).flat()]) {
      const key = r.name.trim().toLowerCase();
      if (!byName.has(key)) byName.set(key, { id: r.id, name: r.name });
      alias.set(r.id, byName.get(key).id);
    }
    this.alias = alias;
    for (const d of this.devices.values()) {
      const room = this.places[d.id]?.room ?? d.room, to = alias.get(room) ?? 'other';
      if (d.room !== to) { d.room = to; this.dirtyDevices.add(d.id); }
    }
    const rooms = [...byName.values(), { id: 'other', name: 'No room set' }];
    if (JSON.stringify(rooms) !== JSON.stringify(this.rooms)) { this.rooms = rooms; this.touch('rooms'); }
  }
  setSource(name, status) {
    if (JSON.stringify(this.sources[name]) === JSON.stringify(status)) return;
    this.sources = { ...this.sources, [name]: status };
    this.touch('sources');
    this.flush();
  }
  // A plug with a lamp on it should light its room. Guess from the name until told.
  asLamp(d, name = d.name) {
    if (!d.plug) return d;
    const lamp = this.places[d.id]?.lamp ?? /\b(lamps?|lights?)\b/i.test(name);
    d.type = lamp ? 'light' : 'switch';
    d.state = { ...d.state, dimmable: lamp ? false : undefined };
    return d;
  }
  // With a `source` the list is everything that service has, so what is missing is gone.
  ingest(list, { source } = {}) {
    if (source) {
      const ids = new Set(list.map((d) => d.id));
      for (const d of this.devices.values()) if (d.source === source && !ids.has(d.id)) { this.devices.delete(d.id); this.dirtyDevices.add(d.id); }
    }
    for (let n of list) {
      const place = this.places[n.id], room = place?.room ?? n.room;
      n = this.asLamp({ ...n, plug: n.type === 'switch', name: place?.name ?? n.name, room: this.alias?.get(room) ?? 'other' }, n.name);
      const d = this.devices.get(n.id);
      if (!d) { this.devices.set(n.id, n); this.dirtyDevices.add(n.id); continue; }
      // Offline readings say nothing, and a blank means "not told": keep what was known.
      const state = { ...d.state };
      if (n.available !== false) for (const [k, v] of Object.entries(n.state)) if (v != null || !(k in state)) state[k] = v;
      if (JSON.stringify([d.name, d.type, d.room, d.available, d.state]) === JSON.stringify([n.name, n.type, n.room, n.available, state])) continue;
      const before = d.state;
      Object.assign(d, n, { state });
      this.dirtyDevices.add(d.id);
      this.react(d, before);
    }
    if (!this.rooms.length) this.mergeRooms();
  }

  // ---- time passing
  tick() {
    const now = this.now(), prev = this.last;
    if (now <= prev) return;
    this.last = now;
    // Catch up on minutes a sleepy timer skipped, but not on hours spent off.
    for (let m = Math.max(Math.floor(prev / MIN), Math.floor(now / MIN) - 5) + 1; m <= Math.floor(now / MIN); m++) this.minute(m);

    const a = this.alarm;
    if (a.status === 'arming' && now >= a.until) { this.alarm = { ...a, status: 'armed', until: 0 }; this.touch('alarm'); }
    if (a.status === 'pending' && now >= a.until) {
      this.alarm = { ...a, status: 'triggered', until: 0 };
      this.alert('critical', `Alarm: ${a.cause}`);
      this.touch('alarm');
    }
    const dt = now - prev;
    if (!this.drivers) this.simulateTime(Math.min(dt, 10 * MIN) / 1000);
    this.meter(now, dt > 5 * MIN ? 0 : dt);
    this.flush();
  }

  minute(m) {
    const at = new Date(m * MIN), t = hhmm(at);
    const sun = sunTimes(at, this.settings.lat, this.settings.lon);
    if (t === '00:00') { this.dirty.settings = true; }
    for (const r of [...this.routines]) {
      const g = r.trigger;
      if (!r.enabled) continue;
      if (g.kind === 'time' && g.at === t && g.days.includes(at.getDay())) this.run(r);
      if (g.kind === 'sun' && sun[g.event] != null && Math.floor(sun[g.event] / MIN) + g.offset === m) this.run(r);
    }
  }

  power() {
    const { meter, solar } = this.settings, rooms = {};
    let sum = 0;
    for (const d of this.devices.values()) {
      if (d.id === meter || d.id === solar) continue;
      const w = Math.max(0, wattsOf(d));
      sum += w;
      if (w) rooms[d.room] = (rooms[d.room] ?? 0) + w;
    }
    const get = (id) => Math.max(0, this.devices.get(id) ? wattsOf(this.devices.get(id)) : 0);
    return { use: meter ? get(meter) : sum, solar: get(solar), rooms };
  }

  // Add up energy by the hour. Temperatures keep the latest reading.
  meter(now, dt) {
    const t = new Date(now).setMinutes(0, 0, 0);
    let h = this.hours.at(-1);
    if (!h || h.t !== t) {
      h = { t, use: 0, solar: 0, grid: 0, rooms: {}, temps: {} };
      this.hours.push(h);
      if (this.hours.length > MAX_HOURS) this.hours.shift();
      this.touch('hours');
    }
    const p = this.power(), k = dt / HOUR / 1000;
    h.use += p.use * k; h.solar += p.solar * k; h.grid += Math.max(0, p.use - p.solar) * k;
    for (const [r, w] of Object.entries(p.rooms)) h.rooms[r] = (h.rooms[r] ?? 0) + w * k;
    for (const d of this.devices.values()) if (d.type === 'climate' && d.state.current != null) h.temps[d.id] = round(d.state.current);
    if (this.weather) h.out = round(this.weather.temp);
    this.touch('hour');
  }

  // ---- simulated physics
  simPower(d) {
    const s = d.state, w = { light: () => (s.on ? (d.rated ?? 9) * s.brightness / 100 : 0), switch: () => (s.on ? d.rated ?? 60 : 0),
      fan: () => (s.on ? 0.45 * s.speed : 0), media: () => (s.playing ? 45 : 2), climate: () => (s.action === 'idle' ? 0 : 750),
      vacuum: () => (s.status === 'docked' && s.battery < 100 ? 28 : 0) }[d.type];
    if (w) s.watts = round(w());
  }
  simulateTime(sec) {
    const now = this.now();
    this.weather = simWeather(now);
    this.touch('weather');
    for (const d of this.devices.values()) {
      const s = d.state, patch = {};
      if (d.type === 'climate') {
        const heat = s.mode === 'heat' || s.mode === 'auto', cool = s.mode === 'cool' || s.mode === 'auto';
        // Auto keeps a band either side of the target so it never fights itself.
        const gap = s.mode === 'auto' ? 1 : 0;
        let action = s.action;
        if (action === 'heating' && (!heat || s.current >= s.target + 0.2 - gap)) action = 'idle';
        if (action === 'cooling' && (!cool || s.current <= s.target - 0.2 + gap)) action = 'idle';
        if (action === 'idle' && heat && s.current < s.target - 0.3 - gap) action = 'heating';
        if (action === 'idle' && cool && s.current > s.target + 0.3 + gap) action = 'cooling';
        const push = action === 'heating' ? 0.0009 : action === 'cooling' ? -0.0009 : 0;
        patch.action = action;
        patch.current = round(s.current + sec * (push + (this.weather.temp - s.current) * 0.000012), 3);
      } else if (d.type === 'vacuum') {
        if (s.status === 'cleaning') { patch.battery = Math.max(0, round(s.battery - sec * 0.02, 2)); if (patch.battery < 15) patch.status = 'docked'; }
        else if (s.battery < 100) patch.battery = Math.min(100, round(s.battery + sec * 0.015, 2));
      } else if (d.type === 'sensor' && s.kind === 'power' && d.id === this.settings.solar) {
        patch.value = simSolar(now, this.sun());
      } else if (d.type === 'sensor' && s.kind === 'temperature' && d.follows) {
        const c = this.devices.get(d.follows);
        if (c) patch.value = round(c.state.current + (d.offset ?? 0));
      } else if (d.type === 'motion') {
        if (s.motion && this.random() < sec / 25) patch.motion = false;
        else if (!s.motion && this.alarm.mode === 'off' && this.random() < sec / 240) patch.motion = true;
      }
      if (Object.entries(patch).some(([k, v]) => s[k] !== v)) this.apply(d, patch);
    }
  }
}

const matches = (t, v) => (t.op === 'is' ? v === t.value : t.op === 'above' ? v > t.value : v < t.value);

const TRACKS = [['Pink Moon', 'Nick Drake'], ['So What', 'Miles Davis'], ['Golden Brown', 'The Stranglers'], ['Teardrop', 'Massive Attack']];
function simulate(d, patch) {
  if (patch.skip) {
    const n = TRACKS.length, i = Math.max(0, TRACKS.findIndex((t) => t[0] === d.state.title));
    const [title, artist] = TRACKS[(i + (patch.skip === 'next' ? 1 : n - 1)) % n];
    const { skip, ...rest } = patch;
    return { ...rest, title, artist, playing: true };
  }
  if (patch.playing && !d.state.title) return { ...patch, title: TRACKS[0][0], artist: TRACKS[0][1] };
  if (d.type === 'climate' && patch.mode === 'off') return { ...patch, action: 'idle' };
  return patch;
}

function capture(d) {
  const s = d.state;
  switch (d.type) {
    case 'light': return s.on ? { on: true, ...(s.brightness ? { brightness: s.brightness } : {}), ...(s.kelvin ? { kelvin: Math.min(6500, Math.max(2200, s.kelvin)) } : s.rgb ? { rgb: s.rgb } : {}) } : { on: false };
    case 'switch': return { on: !!s.on };
    case 'fan': return s.on ? { on: true, ...(s.speed ? { speed: s.speed } : {}) } : { on: false };
    case 'climate': return s.target == null ? { mode: s.mode } : { mode: s.mode, target: s.target };
    case 'lock': return s.locked ? { locked: true } : null; // a scene never unlocks
    case 'cover': return { position: s.position };
    case 'media': return { playing: !!s.playing, ...(s.volume == null ? {} : { volume: s.volume }) };
    default: return null;
  }
}

function describe(d, p) {
  const n = d.name;
  if (p.locked !== undefined) return `${n} ${p.locked ? 'locked' : 'unlocked'}`;
  if (p.position !== undefined) return p.position === 0 ? `${n} closed` : p.position === 100 ? `${n} opened` : `${n} set to ${p.position}% open`;
  if (p.on === false) return `${n} turned off`;
  if (p.brightness !== undefined) return `${n} set to ${p.brightness}%`;
  if (p.speed !== undefined) return `${n} set to ${p.speed}%`;
  if (p.kelvin !== undefined || p.rgb !== undefined) return `${n} colour changed`;
  if (p.on) return `${n} turned on`;
  if (p.target !== undefined) return `${n} target changed`;
  if (p.mode !== undefined) return `${n} set to ${p.mode}`;
  if (p.skip) return `${n} skipped to the ${p.skip} track`;
  if (p.playing !== undefined) return `${n} ${p.playing ? 'playing' : 'paused'}`;
  if (p.volume !== undefined) return `${n} volume ${p.volume}%`;
  if (p.status) return `${n} ${p.status === 'cleaning' ? 'started cleaning' : 'sent home'}`;
  if (p.open !== undefined) return `${n} ${p.open ? 'opened' : 'closed'}`;
  if (p.motion !== undefined) return `${n} ${p.motion ? 'saw movement' : 'cleared'}`;
  if (p.wet !== undefined) return `${n} ${p.wet ? 'is wet' : 'is dry'}`;
  if (p.alarm !== undefined) return `${n} ${p.alarm ? 'went off' : 'cleared'}`;
  return `${n} changed`;
}

export function simWeather(t) {
  const d = new Date(t), h = d.getHours() + d.getMinutes() / 60;
  return { temp: round(7 + 4 * Math.sin((h - 9) / 24 * 2 * Math.PI) + 2 * Math.sin(t / 864e5 * 1.7)), condition: ['Clear', 'Cloudy', 'Light rain', 'Clear'][Math.floor(t / 216e5) % 4] };
}
export function simSolar(t, { sunrise, sunset }) {
  if (sunrise == null || t <= sunrise || t >= sunset) return 0;
  const cloud = [1, 0.55, 0.3, 1][Math.floor(t / 216e5) % 4];
  return Math.round(2600 * cloud * Math.sin((t - sunrise) / (sunset - sunrise) * Math.PI));
}
