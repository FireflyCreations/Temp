// The drivers against stand-in Govee and Home Assistant servers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createButtercup } from '../server.js';
import { Home } from '../public/engine.js';

const listen = (s) => new Promise((r) => s.listen(0, '127.0.0.1', () => r(`http://127.0.0.1:${s.address().port}`)));
const until = async (f, what) => { for (let i = 0; i < 200; i++) { if (f()) return; await new Promise((r) => setTimeout(r, 20)); } assert.fail(`never happened: ${what}`); };
const quiet = () => {};

function fakeGovee() {
  const light = { on: 0, b: 30 }, sent = [], cap = (type, instance, parameters = {}) => ({ type: `devices.capabilities.${type}`, instance, parameters });
  const server = createServer(async (req, res) => {
    let s = ''; for await (const c of req) s += c;
    const say = (code, b) => { res.writeHead(code); res.end(JSON.stringify(b)); };
    if (req.headers['govee-api-key'] !== 'good-key-123') return say(401, { message: 'no' });
    if (req.url === '/user/devices') return say(200, { code: 200, data: [
      { sku: 'H6601', device: 'AA:BB', deviceName: 'TV strip', type: 'devices.types.light', capabilities: [cap('on_off', 'powerSwitch'), cap('range', 'brightness'), cap('color_setting', 'colorRgb'), cap('color_setting', 'colorTemperatureK', { range: { min: 2700, max: 6500 } })] },
      { sku: 'H5080', device: 'EE:FF', deviceName: 'Yellow Lamp', type: 'devices.types.socket', capabilities: [cap('on_off', 'powerSwitch')] },
      { sku: 'BROKEN', device: '98', deviceName: 'Odd one', type: 'devices.types.socket', capabilities: [cap('on_off', 'powerSwitch')] },
      { sku: 'SameModeGroup', device: '99', deviceName: 'All strips', type: 'devices.types.light', capabilities: [cap('on_off', 'powerSwitch')] },
      { sku: 'H5179', device: 'CC:DD', deviceName: 'Loft', type: 'devices.types.thermometer', capabilities: [cap('property', 'sensorTemperature'), cap('property', 'sensorHumidity')] }] });
    const { payload } = JSON.parse(s);
    if (req.url === '/device/control') { sent.push(payload); if (payload.capability.instance === 'powerSwitch') light.on = payload.capability.value; if (payload.capability.instance === 'brightness') light.b = payload.capability.value; return say(200, { code: 200 }); }
    if (payload.sku === 'BROKEN') return say(200, { code: 400, msg: 'devices not exist' });
    const v = payload.sku === 'H5179' ? { online: true, sensorTemperature: 68, sensorHumidity: 51 } : { online: true, powerSwitch: light.on, brightness: light.b, colorTemperatureK: 0 };
    say(200, { code: 200, payload: { capabilities: Object.entries(v).map(([instance, value]) => ({ instance, state: { value } })) } });
  });
  return { server, light, sent };
}

// Just enough of a WebSocket server for small text frames.
function fakeHA() {
  const calls = [], socks = new Set();
  const states = [
    { entity_id: 'light.lamp', state: 'off', attributes: { friendly_name: 'Lamp', supported_color_modes: ['brightness'] } },
    { entity_id: 'lock.front', state: 'locked', attributes: { friendly_name: 'Front' } },
    { entity_id: 'climate.hall', state: 'heat', attributes: { friendly_name: 'Hall', temperature: 68, current_temperature: 66, hvac_modes: ['heat', 'off'] } },
    { entity_id: 'binary_sensor.door', state: 'off', attributes: { friendly_name: 'Door', device_class: 'door' } },
    { entity_id: 'sensor.secret', state: '3', attributes: { device_class: 'power', unit_of_measurement: 'W' } },
    { entity_id: 'sun.sun', state: 'up', attributes: {} }];
  const frame = (o) => { const b = Buffer.from(JSON.stringify(o)); return Buffer.concat([b.length < 126 ? Buffer.from([0x81, b.length]) : Buffer.from([0x81, 126, b.length >> 8, b.length & 255]), b]); };
  const server = createServer();
  server.on('upgrade', (req, sock) => {
    socks.add(sock); sock.on('error', quiet);
    sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`);
    sock.write(frame({ type: 'auth_required' }));
    let buf = Buffer.alloc(0);
    sock.on('data', (d) => {
      buf = Buffer.concat([buf, d]);
      for (;;) {
        if (buf.length < 6) return;
        let n = buf[1] & 127, o = 2; if (n === 126) { n = buf.readUInt16BE(2); o = 4; }
        if (buf.length < o + 4 + n) return;
        const op = buf[0] & 15, key = buf.subarray(o, o + 4), text = Buffer.from(buf.subarray(o + 4, o + 4 + n).map((x, i) => x ^ key[i % 4])).toString();
        buf = buf.subarray(o + 4 + n);
        if (op === 8) { sock.end(); return; }
        const m = JSON.parse(text), ok = (result) => sock.write(frame({ id: m.id, type: 'result', success: true, result }));
        if (m.type === 'auth') sock.write(frame({ type: m.access_token === 'good-token' ? 'auth_ok' : 'auth_invalid' }));
        else if (m.type === 'get_config') ok({ unit_system: { temperature: '°F' }, latitude: 51.5, longitude: -0.1, location_name: 'Real home' });
        else if (m.type.includes('area_')) ok([{ area_id: 'lounge', name: 'Lounge' }]);
        else if (m.type.includes('device_')) ok([{ id: 'dev1', area_id: 'lounge' }]);
        else if (m.type.includes('entity_')) ok([{ entity_id: 'light.lamp', device_id: 'dev1' }, { entity_id: 'sensor.secret', hidden_by: 'user' }]);
        else if (m.type === 'get_states') ok(states);
        else if (m.type === 'call_service') { calls.push(m); ok({}); if (m.service === 'turn_on') change('light.lamp', 'on', { brightness: 128 }); }
        else ok(null);
      }
    });
  });
  const change = (id, state, attributes = {}) => { const s = states.find((x) => x.entity_id === id); s.state = state; Object.assign(s.attributes, attributes); for (const k of socks) k.write(frame({ type: 'event', event: { data: { entity_id: id, new_state: s } } })); };
  return { server, calls, change, stop: () => { for (const s of socks) s.destroy(); server.close(); } };
}

async function app(t, opts = {}) {
  const dataDir = opts.dataDir ?? await mkdtemp(join(tmpdir(), 'buttercup-'));
  const a = await createButtercup({ dataDir, log: quiet, ...opts });
  const url = await listen(a.server);
  t.after(async () => { await a.close(); await rm(dataDir, { recursive: true, force: true }); });
  const post = async (path, body, headers = {}) => { const r = await fetch(url + path, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }); return { status: r.status, headers: r.headers, body: await r.json() }; };
  return { a, url, post, dataDir };
}

test('Govee: connect from the page, read, control, survive an unreadable group', async (t) => {
  const g = fakeGovee(), api = await listen(g.server); t.after(() => g.server.close());
  const { a, post, dataDir } = await app(t, { options: { govee: { api, every: 100 } } });
  assert.equal(a.home.drivers, null);
  assert.equal((await post('/api/connect', { kind: 'govee', key: 'good-key-123' })).status, 200);
  await until(() => a.home.sources.govee?.on, 'connected');
  const strip = a.home.devices.get('govee:H6601:AA:BB');
  assert.deepEqual([strip.state.on, strip.state.brightness, strip.state.kelvin], [false, 30, null]);
  assert.ok(![...a.home.devices.keys()].some((k) => k.includes('Group')));
  assert.equal(a.home.devices.get('govee:H5179:CC:DD:temp').state.value, 20); // 68 °F
  assert.equal((await post('/api/op', { op: 'set', args: { id: strip.id, set: { brightness: 80 } } })).status, 200);
  assert.deepEqual(g.sent.map((x) => [x.device, x.capability.instance, x.capability.value]), [['AA:BB', 'powerSwitch', 1], ['AA:BB', 'brightness', 80]]);
  assert.equal(a.home.devices.get(strip.id).state.brightness, 80);
  await post('/api/op', { op: 'set', args: { id: strip.id, set: { kelvin: 2200 } } });
  assert.equal(g.sent.at(-1).capability.value, 2700); // held to what the lamp can do
  await post('/api/op', { op: 'set', args: { id: strip.id, set: { rgb: 0xff0000 } } });
  assert.deepEqual([g.sent.at(-1).capability.instance, g.sent.at(-1).capability.value], ['colorRgb', 0xff0000]);
  // A plug called a lamp counts as a light, but is never asked to dim.
  const plug = 'govee:H5080:EE:FF', n = g.sent.length;
  assert.equal(a.home.devices.get(plug).type, 'light');
  await post('/api/op', { op: 'set', args: { id: plug, set: { brightness: 40 } } });
  assert.deepEqual(g.sent.slice(n).map((x) => x.capability.instance), ['powerSwitch']);
  await post('/api/op', { op: 'device.save', args: { device: { id: plug, name: 'Yellow Lamp', room: 'other', lamp: false } } });
  assert.equal(a.home.devices.get(plug).type, 'switch');
  // Govee has no rooms, so they are chosen here, and stick.
  const room = (await post('/api/op', { op: 'room.add', args: { name: 'Lounge' } })).body.id;
  await post('/api/op', { op: 'device.save', args: { device: { id: strip.id, name: 'Telly', room } } });
  await new Promise((r) => setTimeout(r, 250));
  assert.deepEqual([a.home.devices.get(strip.id).name, a.home.devices.get(strip.id).room], ['Telly', room]);
  assert.equal((await stat(join(dataDir, 'connections.json'))).mode & 0o777, 0o600);
  assert.ok(!JSON.stringify(a.home.snapshot()).includes('good-key'));
  await post('/api/connect', { kind: 'govee', remove: true });
  assert.equal(a.home.drivers, null);
  assert.ok(!(await readFile(join(dataDir, 'connections.json'), 'utf8')).includes('good-key'));
});

test('Govee: a refused key says so and stops', async (t) => {
  const g = fakeGovee(), api = await listen(g.server); t.after(() => g.server.close());
  const { a } = await app(t, { connections: { govee: { key: 'bad-key-000' } }, options: { govee: { api } } });
  await until(() => /refused/.test(a.home.sources.govee.problem), 'problem shown');
});

test('Home Assistant: rooms, units, live changes, commands and routines', async (t) => {
  const h = fakeHA(), url = await listen(h.server); t.after(h.stop);
  const { a, post } = await app(t, { connections: { homeassistant: { url, token: 'good-token' } } });
  await until(() => a.home.sources.homeassistant.on, 'connected');
  assert.deepEqual([...a.home.devices.keys()].sort(), ['binary_sensor.door', 'climate.hall', 'light.lamp', 'lock.front']);
  assert.equal(a.home.rooms.find((r) => r.id === a.home.devices.get('light.lamp').room).name, 'Lounge');
  assert.equal(a.home.devices.get('climate.hall').state.target, 20);
  assert.deepEqual([a.home.settings.name, a.home.settings.lat], ['Buttercup', 51.5]);
  const set = (id, s) => post('/api/op', { op: 'set', args: { id, set: s } });
  await set('light.lamp', { brightness: 50 });
  assert.deepEqual(h.calls.at(-1).service_data, { brightness_pct: 50 });
  await until(() => a.home.devices.get('light.lamp').state.on, 'light reported on');
  assert.equal(a.home.devices.get('light.lamp').state.brightness, 50);
  await set('climate.hall', { target: 21 });
  assert.equal(h.calls.at(-1).service_data.temperature, 70);
  await post('/api/op', { op: 'routine.save', args: { routine: { name: 'Door locks', trigger: { kind: 'device', device: 'binary_sensor.door', field: 'open', op: 'is', value: false }, actions: [{ kind: 'device', device: 'lock.front', set: { locked: true } }] } } });
  h.change('binary_sensor.door', 'on'); h.change('binary_sensor.door', 'off');
  await until(() => h.calls.at(-1).service === 'lock', 'routine locked the door');
  h.change('lock.front', 'unavailable');
  await until(() => a.home.devices.get('lock.front').available === false, 'offline');
  assert.match((await set('lock.front', { locked: false })).body.error, /offline/);
});

test('Home Assistant: a refused token says so', async (t) => {
  const h = fakeHA(), url = await listen(h.server); t.after(h.stop);
  const { a } = await app(t, { connections: { homeassistant: { url, token: 'bad-token' } } });
  await until(() => /refused/.test(a.home.sources.homeassistant.problem), 'problem shown');
});

test('the same room in two services is one room', () => {
  const home = new Home({ drivers: { a: {}, b: {} } });
  home.setRooms('a', [{ id: '1', name: 'Kitchen' }]); home.setRooms('b', [{ id: '2', name: 'kitchen ' }]);
  home.ingest([{ id: 'x', name: 'X', type: 'light', room: '2', source: 'b', state: {} }], { source: 'b' });
  assert.equal(home.devices.get('x').room, '1');
  home.ingest([], { source: 'a' });
  assert.ok(home.devices.has('x'));
  home.ingest([], { source: 'b' });
  assert.ok(!home.devices.has('x'));
});

test('server: other sites, other hosts and path tricks are refused', async (t) => {
  const { url, post } = await app(t);
  assert.equal((await post('/api/op', { op: 'alert.dismiss' }, { origin: 'http://evil.example' })).status, 403);
  const { request } = await import('node:http');
  const code = await new Promise((r) => request(url + '/api/me', { headers: { host: 'evil.example' } }, (x) => r(x.statusCode)).end());
  assert.equal(code, 403);
  for (const p of ['/..%2fserver.js', '/%2e%2e/package.json', '/%ZZ', '/data/connections.json']) assert.ok([400, 404].includes((await fetch(url + p)).status), p);
  assert.equal((await fetch(url + '/api/op', { method: 'POST', body: '{}', headers: { 'content-type': 'text/plain' } })).status, 400);
});

test('server: password sign-in', async (t) => {
  const { url, post } = await app(t, { password: 'open sesame' });
  assert.equal((await post('/api/op', { op: 'alert.dismiss' })).status, 401);
  assert.equal((await fetch(url + '/api/events')).status, 401);
  assert.equal((await post('/api/login', { password: 'nope' })).status, 401);
  const r = await post('/api/login', { password: 'open sesame' }), cookie = r.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly; SameSite=Strict/);
  assert.equal((await post('/api/op', { op: 'alert.dismiss' }, { cookie: cookie.split(';')[0] })).status, 200);
});
