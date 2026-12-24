// The simulated house: rooms on two floors, devices, scenes, routines and
// thirty days of made-up energy history.
import { simSolar, simWeather, sunTimes } from './engine.js';

const HOUR = 3_600_000;

export function demoHome(now) {
  const room = (id, name, kind, floor, x, y, w, h) => ({ id, name, kind, floor, x, y, w, h });
  const rooms = [
    room('living', 'Living room', 'living', 'Downstairs', 0, 0, 5, 5),
    room('kitchen', 'Kitchen', 'kitchen', 'Downstairs', 5, 0, 4, 5),
    room('garage', 'Garage', 'garage', 'Downstairs', 9, 0, 3, 5),
    room('hall', 'Hall', 'hall', 'Downstairs', 0, 5, 4, 3),
    room('office', 'Office', 'office', 'Downstairs', 4, 5, 4, 3),
    room('garden', 'Garden', 'garden', 'Downstairs', 8, 5, 4, 3),
    room('bedroom', 'Main bedroom', 'bed', 'Upstairs', 0, 0, 5, 5),
    room('bathroom', 'Bathroom', 'bath', 'Upstairs', 5, 0, 3, 5),
    room('kids', 'Kids’ room', 'bed', 'Upstairs', 8, 0, 4, 5),
    room('landing', 'Landing', 'hall', 'Upstairs', 0, 5, 6, 3),
    room('guest', 'Guest room', 'bed', 'Upstairs', 6, 5, 6, 3),
  ];
  const devices = [];
  const add = (id, name, type, roomId, state, extra = {}) => devices.push({ id, name, type, room: roomId, state, ...extra });
  const light = (id, name, r, on, brightness = 70, kelvin = 2700, rated = 9) => add(id, name, 'light', r, { on, brightness, kelvin }, { rated });
  const plug = (id, name, r, on, rated) => add(id, name, 'switch', r, { on }, { rated });

  light('l-living', 'Ceiling light', 'living', true, 60, 2700, 24);
  light('l-lamp', 'Reading lamp', 'living', true, 45, 2200);
  add('m-living', 'Living room speaker', 'media', 'living', { playing: true, volume: 28, title: 'So What', artist: 'Miles Davis' });
  add('b-living', 'Living room blinds', 'cover', 'living', { position: 40 });
  add('t-down', 'Downstairs thermostat', 'climate', 'living', { mode: 'heat', target: 21, current: 20.4, humidity: 44, action: 'heating' });
  add('mo-living', 'Living room motion', 'motion', 'living', { motion: true });
  light('l-kitchen', 'Kitchen spots', 'kitchen', true, 90, 4000, 36);
  light('l-counter', 'Counter strip', 'kitchen', false, 60, 3000, 14);
  plug('p-coffee', 'Coffee machine', 'kitchen', false, 1100);
  plug('p-fridge', 'Fridge freezer', 'kitchen', true, 85);
  add('c-back', 'Back door', 'contact', 'kitchen', { open: false });
  add('s-kitchen', 'Kitchen temperature', 'sensor', 'kitchen', { value: 21.2, unit: '°C', kind: 'temperature' }, { follows: 't-down', offset: 0.8 });
  add('sm-kitchen', 'Kitchen smoke alarm', 'smoke', 'kitchen', { alarm: false });
  add('g-door', 'Garage door', 'cover', 'garage', { position: 0 });
  plug('p-ev', 'Car charger', 'garage', false, 7200);
  light('l-garage', 'Garage light', 'garage', false, 100, 4000, 20);
  add('w-garage', 'Washing machine leak', 'leak', 'garage', { wet: false });
  light('l-hall', 'Hall light', 'hall', false, 50, 2700, 12);
  add('k-front', 'Front door lock', 'lock', 'hall', { locked: true });
  add('c-front', 'Front door', 'contact', 'hall', { open: false });
  add('mo-hall', 'Hall motion', 'motion', 'hall', { motion: false });
  add('v-hall', 'Robot vacuum', 'vacuum', 'hall', { status: 'docked', battery: 100 });
  light('l-office', 'Desk lamp', 'office', false, 80, 4000);
  plug('p-office', 'Desk power', 'office', true, 110);
  light('l-garden', 'Path lights', 'garden', false, 70, 2700, 18);
  add('cam-garden', 'Garden camera', 'camera', 'garden', {});
  add('solar', 'Solar panels', 'sensor', 'garden', { value: 0, unit: 'W', kind: 'power' });
  light('l-bed', 'Bedroom light', 'bedroom', false, 40, 2700, 15);
  light('l-bedside', 'Bedside lamp', 'bedroom', true, 25, 2200, 7);
  add('b-bed', 'Bedroom blinds', 'cover', 'bedroom', { position: 0 });
  add('t-up', 'Upstairs thermostat', 'climate', 'bedroom', { mode: 'heat', target: 19, current: 19.1, humidity: 48, action: 'idle' });
  add('f-bed', 'Bedroom fan', 'fan', 'bedroom', { on: false, speed: 40 });
  light('l-bath', 'Mirror light', 'bathroom', false, 100, 4000, 14);
  plug('p-towel', 'Towel rail', 'bathroom', true, 120);
  add('w-bath', 'Bathroom leak', 'leak', 'bathroom', { wet: false });
  light('l-kids', 'Night light', 'kids', true, 15, 2200, 5);
  add('c-kids', 'Kids’ room window', 'contact', 'kids', { open: true });
  add('s-kids', 'Kids’ room temperature', 'sensor', 'kids', { value: 18.8, unit: '°C', kind: 'temperature' }, { follows: 't-up', offset: -0.3 });
  light('l-landing', 'Landing light', 'landing', false, 40, 2700, 10);
  add('sm-landing', 'Landing smoke alarm', 'smoke', 'landing', { alarm: false });
  light('l-guest', 'Guest light', 'guest', false, 60, 2700, 12);

  const lights = devices.filter((d) => d.type === 'light').map((d) => d.id);
  const off = (except = []) => lights.filter((l) => !except.includes(l)).map((device) => ({ device, set: { on: false } }));
  const scenes = [
    { id: 'morning', name: 'Morning', icon: 'sun', sets: [
      { device: 'l-kitchen', set: { on: true, brightness: 100 } }, { device: 'p-coffee', set: { on: true } },
      { device: 'b-living', set: { position: 100 } }, { device: 'b-bed', set: { position: 100 } }, { device: 't-down', set: { mode: 'heat', target: 21 } }] },
    { id: 'evening', name: 'Evening', icon: 'lamp', sets: [
      { device: 'l-living', set: { on: true, brightness: 45, kelvin: 2700 } }, { device: 'l-lamp', set: { on: true, brightness: 60 } },
      { device: 'l-counter', set: { on: true, brightness: 50 } }, { device: 'l-garden', set: { on: true, brightness: 70 } }, { device: 'b-living', set: { position: 0 } }] },
    { id: 'film', name: 'Film night', icon: 'film', sets: [
      { device: 'l-living', set: { on: false } }, { device: 'l-lamp', set: { on: true, brightness: 12 } }, { device: 'l-kitchen', set: { on: false } },
      { device: 'b-living', set: { position: 0 } }, { device: 'm-living', set: { playing: false } }] },
    { id: 'night', name: 'Good night', icon: 'moon', sets: [
      ...off(['l-kids']), { device: 'l-kids', set: { on: true, brightness: 10 } }, { device: 'k-front', set: { locked: true } },
      { device: 'm-living', set: { playing: false } }, { device: 'g-door', set: { position: 0 } }, { device: 'p-coffee', set: { on: false } }, { device: 't-down', set: { target: 17 } }] },
    { id: 'leave', name: 'Leaving', icon: 'door', sets: [
      ...off(), { device: 'k-front', set: { locked: true } }, { device: 'm-living', set: { playing: false } }, { device: 'p-coffee', set: { on: false } },
      { device: 't-down', set: { target: 16 } }, { device: 't-up', set: { target: 16 } }] },
  ];
  const all = [0, 1, 2, 3, 4, 5, 6];
  const routine = (id, name, trigger, actions, condition = null, enabled = true) => ({ id, name, enabled, trigger, condition, actions, lastRun: 0 });
  const routines = [
    routine('r-wake', 'Weekday wake-up', { kind: 'time', at: '06:45', days: [1, 2, 3, 4, 5] }, [{ kind: 'scene', scene: 'morning' }], { alarm: 'off' }),
    routine('r-dusk', 'Lights at dusk', { kind: 'sun', event: 'sunset', offset: -15 }, [{ kind: 'scene', scene: 'evening' }], { alarm: 'off' }),
    routine('r-hall', 'Hall light on movement', { kind: 'device', device: 'mo-hall', field: 'motion', op: 'is', value: true }, [{ kind: 'device', device: 'l-hall', set: { on: true, brightness: 40 } }], { from: '18:00', to: '23:30' }),
    routine('r-hall-off', 'Hall light off when clear', { kind: 'device', device: 'mo-hall', field: 'motion', op: 'is', value: false }, [{ kind: 'device', device: 'l-hall', set: { on: false } }]),
    routine('r-cold', 'Kids’ room too cold', { kind: 'device', device: 's-kids', field: 'value', op: 'below', value: 16 }, [{ kind: 'device', device: 't-up', set: { mode: 'heat', target: 20 } }, { kind: 'notify', text: 'Kids’ room got cold, so the heating was turned up' }]),
    routine('r-night', 'Lock up at night', { kind: 'time', at: '23:15', days: all }, [{ kind: 'scene', scene: 'night' }, { kind: 'alarm', mode: 'home' }], null, false),
  ];

  // Thirty days of hourly history from a daily pattern plus steady wobble.
  const lon = -new Date(new Date(now).getFullYear(), 0, 1).getTimezoneOffset() / 4;
  const shape = [0.28, 0.25, 0.24, 0.24, 0.26, 0.35, 0.9, 1.25, 0.9, 0.55, 0.5, 0.55, 0.75, 0.6, 0.5, 0.55, 0.8, 1.3, 1.7, 1.55, 1.25, 1.0, 0.7, 0.4];
  const share = { living: 0.27, kitchen: 0.29, garage: 0.12, hall: 0.03, office: 0.09, garden: 0.02, bedroom: 0.09, bathroom: 0.06, kids: 0.02, guest: 0.01 };
  const wobble = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  const hours = [], start = new Date(now).setMinutes(0, 0, 0);
  for (let i = 24 * 30; i >= 1; i--) {
    const t = start - i * HOUR, d = new Date(t), h = d.getHours(), n = Math.floor(t / HOUR);
    const use = shape[h] * (0.8 + 0.4 * wobble(n)) * ([0, 6].includes(d.getDay()) ? 1.2 : 1);
    const solar = simSolar(t + HOUR / 2, sunTimes(d, 40, lon)) / 1000;
    const total = Object.values(share).reduce((a, b) => a + b), parts = Object.fromEntries(Object.entries(share).map(([k, v]) => [k, use * v / total]));
    const night = h < 6 || h >= 23;
    hours.push({ t, use, solar, grid: Math.max(0, use - solar), rooms: parts,
      temps: { 't-down': Math.round((night ? 18.2 : 20.4 + wobble(n) * 0.8) * 10) / 10, 't-up': Math.round((night ? 18.4 : 18.9 + wobble(n + 7) * 0.7) * 10) / 10 }, out: simWeather(t).temp });
  }
  return { settings: { name: 'Sample house', solar: 'solar' }, rooms, devices, scenes, routines, hours, weather: simWeather(now) };
}
