import test from 'node:test';
import assert from 'node:assert/strict';
import { Home, sunTimes } from '../public/engine.js';
import { demoHome } from '../public/demo.js';

const at = (y, m, d, h = 12, min = 0) => +new Date(y, m, d, h, min);
function house(start = at(2026, 5, 10)) {
  const clock = { t: start }, home = new Home({ seed: demoHome, now: () => clock.t, random: () => 0.999 });
  return { home, wait(ms, step = 2000) { const end = clock.t + ms; while (clock.t < end) { clock.t = Math.min(end, clock.t + step); home.tick(); } } };
}
const st = (h, id) => h.devices.get(id).state;

test('commands are checked before anything changes', async () => {
  const { home } = house();
  for (const set of [{ on: 'yes' }, { brightness: 0 }, { brightness: NaN }, { nope: 1 }, { constructor: 1 }, {}, null]) await assert.rejects(home.dispatch('set', { id: 'l-hall', set }));
  await assert.rejects(home.dispatch('load', {}), /Unknown/);
  await assert.rejects(home.dispatch('set', { id: 'missing', set: { on: true } }), /no longer/);
  await home.dispatch('set', { id: 'l-hall', set: { brightness: 40 } });
  assert.equal(st(home, 'l-hall').on, true);
});

test('undo restores a scene but never unlocks a door', async () => {
  const { home } = house();
  await home.dispatch('set', { id: 'k-front', set: { locked: false } });
  const { undo } = await home.dispatch('scene.apply', { id: 'night' });
  assert.equal(st(home, 'k-front').locked, true);
  assert.equal(st(home, 'l-living').on, false);
  await home.dispatch('batch', { sets: undo });
  assert.equal(st(home, 'l-living').on, true);
  assert.equal(st(home, 'l-living').brightness, 60);
  assert.equal(st(home, 'k-front').locked, true);
});

test('time routines run once, on the right days', () => {
  const { home, wait } = house(at(2026, 5, 10, 6, 44)); // a Wednesday
  wait(3 * 60_000);
  assert.equal(home.log.filter((l) => l.text === 'Weekday wake-up ran').length, 1);
  const sat = house(at(2026, 5, 13, 6, 44));
  sat.wait(3 * 60_000);
  assert.equal(sat.home.log.filter((l) => l.text === 'Weekday wake-up ran').length, 0);
});

test('a routine is not lost when the timer is slow, nor replayed after hours off', () => {
  const slow = house(at(2026, 5, 10, 6, 44)); slow.wait(3 * 60_000, 3 * 60_000);
  assert.ok(slow.home.routine('r-wake').lastRun);
  const off = house(at(2026, 5, 10, 3)); off.wait(6 * 3_600_000, 6 * 3_600_000);
  assert.equal(off.home.routine('r-wake').lastRun, 0);
});

test('device routines respect their time window, including past midnight', async () => {
  const noon = house(); await noon.home.dispatch('set', { id: 'mo-hall', set: { motion: true } });
  assert.equal(st(noon.home, 'l-hall').on, false);
  const eve = house(at(2026, 5, 10, 20)); await eve.home.dispatch('set', { id: 'mo-hall', set: { motion: true } });
  await new Promise(setImmediate);
  assert.equal(st(eve.home, 'l-hall').on, true);
  const c = { from: '22:00', to: '06:00' };
  assert.equal(eve.home.allowed(c, new Date(at(2026, 1, 1, 23))), true);
  assert.equal(eve.home.allowed(c, new Date(at(2026, 1, 1, 5))), true);
  assert.equal(eve.home.allowed(c, new Date(at(2026, 1, 1, 12))), false);
});

test('two routines that trigger each other are stopped', async () => {
  const { home } = house();
  const flip = (name, value) => home.dispatch('routine.save', { routine: { name, trigger: { kind: 'device', device: 'l-guest', field: 'on', op: 'is', value }, actions: [{ kind: 'device', device: 'l-guest', set: { on: !value } }] } });
  await flip('A', true); await flip('B', false);
  await home.dispatch('set', { id: 'l-guest', set: { on: true } });
  await new Promise((r) => setTimeout(r, 50));
  assert.ok(home.routines.some((r) => !r.enabled && ['A', 'B'].includes(r.name)));
  assert.ok(home.alerts.some((a) => /turned off/.test(a.text)));
});

test('alarm: exit delay, entry delay, then alert', async () => {
  const { home, wait } = house();
  await home.dispatch('alarm.set', { mode: 'away' });
  await home.dispatch('set', { id: 'c-front', set: { open: true } }); // on the way out
  assert.equal(home.alarm.status, 'arming');
  await home.dispatch('set', { id: 'c-front', set: { open: false } });
  wait(31_000);
  assert.equal(home.alarm.status, 'armed');
  await home.dispatch('set', { id: 'c-back', set: { open: true } });
  assert.equal(home.alarm.status, 'pending');
  wait(31_000);
  assert.equal(home.alarm.status, 'triggered');
  assert.match(home.alerts[0].text, /Back door opened/);
});

test('PIN guards disarming, is never sent out, and locks after five misses', async () => {
  const { home, wait } = house();
  await home.dispatch('settings.save', { settings: home.settings, pin: '4821' });
  assert.ok(!('pin' in home.snapshot()) && !JSON.stringify(home.snapshot()).includes('"4821"'));
  await home.dispatch('alarm.set', { mode: 'away' });
  await assert.rejects(home.dispatch('alarm.set', { mode: 'home' }), /PIN needed/);
  await assert.rejects(home.dispatch('settings.save', { settings: home.settings, pin: '', currentPin: '1' }), /not right/);
  for (let i = 0; i < 4; i++) await assert.rejects(home.dispatch('alarm.set', { mode: 'off', pin: '0000' }));
  await assert.rejects(home.dispatch('alarm.set', { mode: 'off', pin: '4821' }), /Too many/);
  wait(61_000);
  await home.dispatch('alarm.set', { mode: 'off', pin: '4821' });
  assert.equal(home.alarm.mode, 'off');
  await assert.rejects(home.dispatch('routine.save', { routine: { name: 'x', trigger: { kind: 'sun', event: 'sunset' }, actions: [{ kind: 'alarm', mode: 'off' }] } }), /only arm/);
});

test('energy adds up and gaps are not counted', async () => {
  const { home, wait } = house(at(2026, 5, 10, 0, 0));
  for (const d of [...home.devices.values()]) if (d.type !== 'switch' && d.type !== 'sensor') home.devices.delete(d.id);
  for (const d of home.devices.values()) if (d.type === 'switch') await home.dispatch('set', { id: d.id, set: { on: d.id === 'p-towel' } });
  home.last -= 0; home.hours = [];
  wait(30 * 60_000);
  assert.ok(Math.abs(home.hours.at(-1).use - 0.06) < 0.002, String(home.hours.at(-1).use));
  const before = home.hours.at(-1).use;
  wait(20 * 60_000, 20 * 60_000);
  assert.equal(home.hours.at(-1).use, before);
});

test('saving and loading keeps the home; things in use cannot be deleted', async () => {
  const { home } = house();
  await home.dispatch('scene.capture', { name: 'Mine', devices: ['l-living', 'k-front'] });
  const again = new Home({ saved: JSON.parse(JSON.stringify(home)) });
  assert.equal(again.scenes.at(-1).name, 'Mine');
  assert.equal(again.devices.size, home.devices.size);
  await assert.rejects(home.dispatch('scene.delete', { id: 'evening' }), /uses this scene/);
  await assert.rejects(home.dispatch('device.delete', { id: 'mo-hall' }), /uses this device/);
});

test('sunrise and sunset match published times', () => {
  const { sunrise, sunset } = sunTimes(new Date(2026, 5, 21), 51.5074, -0.1278); // London: 03:43 and 20:21 UTC
  assert.ok(Math.abs(sunrise - Date.UTC(2026, 5, 21, 3, 43)) < 4 * 60_000);
  assert.ok(Math.abs(sunset - Date.UTC(2026, 5, 21, 20, 21)) < 4 * 60_000);
  assert.equal(sunTimes(new Date(2026, 5, 21), 78, 15).sunset, null);
});
