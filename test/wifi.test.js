// Search and control against stand-in gadgets on this computer.
import test from 'node:test';
import assert from 'node:assert/strict';
import dgram from 'node:dgram';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import tls from 'node:tls';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createButtercup } from '../server.js';
import { discover, mdnsParse } from '../lib/discover.js';
import { castPack, castUnpack, scramble, unscramble } from '../lib/wifi.js';

const dir = mkdtempSync(join(tmpdir(), 'buttercup-wifi-'));
let cert = null;
try { execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', join(dir, 'k'), '-out', join(dir, 'c'), '-days', '2', '-subj', '/CN=x'], { stdio: 'ignore' }); cert = { key: readFileSync(join(dir, 'k')), cert: readFileSync(join(dir, 'c')) }; } catch { /* no openssl here */ }
const skip = cert ? false : 'needs openssl';
const listen = (s) => new Promise((r) => s.listen(0, '127.0.0.1', () => r(s.address().port)));
const until = async (f, what) => { for (let i = 0; i < 250; i++) { if (f()) return; await new Promise((r) => setTimeout(r, 20)); } assert.fail(`never happened: ${what}`); };
const web = (mod, log, handle) => mod.createServer(mod === https ? cert : {}, async (q, r) => { let b = ''; for await (const c of q) b += c; if (q.method !== 'GET' || /[?&]|keypress/.test(q.url)) log.push([q.url, q.headers.soapaction?.split('#')[1]?.replace('"', '') ?? '', b]); const out = handle(q, b); if (out == null) { r.statusCode = 404; r.end(); } else r.end(typeof out === 'string' ? out : JSON.stringify(out)); });

// A reply as gadgets send it, with the instance name shared by pointer.
function answer(inst, service, port, txt = {}) {
  const lab = (s) => Buffer.concat(s.split('.').map((l) => Buffer.from([l.length, ...Buffer.from(l)])));
  const u16 = (...n) => Buffer.concat(n.map((x) => Buffer.from([x >> 8, x & 255]))), head = u16(0, 0x8400, 0, 1, 0, 2);
  const sname = Buffer.concat([lab(`${service}.local`), Buffer.from([0])]), iname = Buffer.concat([Buffer.from([Buffer.byteLength(inst)]), Buffer.from(inst), Buffer.from([0xc0, 12])]);
  const at = 12 + sname.length + 10, rr = (t, d) => Buffer.concat([u16(0xc000 | at, t, 1, 0, 120, d.length), d]);
  const t = Buffer.concat(Object.entries(txt).map(([k, v]) => { const s = Buffer.from(`${k}=${v}`); return Buffer.concat([Buffer.from([s.length]), s]); }));
  return Buffer.concat([head, sname, u16(12, 1, 0, 120, iname.length), iname, rr(33, Buffer.concat([u16(0, 0, port), Buffer.from([1, 120, 0])])), rr(16, t.length ? t : Buffer.from([0]))]);
}

test('packets: round trips, and rubbish is refused rather than looping', () => {
  assert.equal(unscramble(scramble('{"a":"é"}')), '{"a":"é"}');
  const m = castUnpack(castPack('receiver-0', 'ns', { type: 'X', pad: 'y'.repeat(300) }).subarray(4));
  assert.deepEqual([m.to, m.ns, m.data.type, m.data.pad.length], ['receiver-0', 'ns', 'X', 300]);
  const good = answer('Den', '_googlecast._tcp', 8009, { id: 'a1' });
  assert.deepEqual({ ...mdnsParse(good)[0] }, { name: 'Den', service: '_googlecast._tcp', port: 8009, txt: { id: 'a1' } });
  for (let n = 12; n < good.length; n++) try { mdnsParse(good.subarray(0, n)); } catch { /* fine */ }
  const loop = Buffer.concat([Buffer.from([0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]), Buffer.from([0xc0, 12, 0, 0])]);
  assert.throws(() => mdnsParse(loop));
});

test('find, connect and control everything', { skip }, async (t) => {
  const log = [], cast = { level: 0.3, player: 'PLAYING', got: [] }, plug = { on: 0 }, stops = [];
  const roku = web(http, log, (q) => ({ '/query/device-info': '<device-info><user-device-name>Den TV</user-device-name><user-device-location>Den</user-device-location><power-mode>PowerOn</power-mode><is-tv>true</is-tv></device-info>', '/query/media-player': '<player error="false" state="play"></player>', '/query/active-app': '<active-app><app id="12">Net &amp; Co</app></active-app>' })[q.url] ?? (q.url.startsWith('/keypress') ? '' : null));
  const wled = web(http, log, (q) => (q.url === '/json/si' ? { state: { on: true, bri: 128, seg: [{ col: [[255, 0, 0]] }] }, info: { name: 'Shelf glow' } } : {}));
  const shelly = web(http, log, (q) => (q.url === '/shelly' ? { gen: 2, name: 'Porch' } : q.url.endsWith('GetStatus') ? { 'switch:0': { output: false, apower: 4.5 } } : {}));
  const sonos = web(http, log, (q) => { const a = q.headers.soapaction ?? ''; return q.url.endsWith('.xml') ? '<root><device><roomName>Den</roomName></device></root>' : /GetTransport/.test(a) ? '<x><CurrentTransportState>PAUSED_PLAYBACK</CurrentTransportState></x>' : /GetPosition/.test(a) ? '<x><TrackMetaData>&lt;item&gt;&lt;dc:title&gt;Blue&lt;/dc:title&gt;&lt;dc:creator&gt;Joni&lt;/dc:creator&gt;&lt;/item&gt;</TrackMetaData></x>' : /GetVolume/.test(a) ? '<x><CurrentVolume>18</CurrentVolume></x>' : '<ok/>'; });
  let pressed = false;
  const hue = web(https, log, (q) => (q.method === 'POST' ? [pressed ? { success: { username: 'u1' } } : { error: { type: 101 } }] : q.method === 'PUT' ? [{ success: {} }] : { lights: { 3: { name: 'Bedside', type: 'Extended color light', state: { on: true, bri: 127, ct: 366, colormode: 'ct', hue: 0, sat: 0, reachable: true } } }, groups: { 1: { type: 'Room', name: 'Bedroom', lights: ['3'] } }, sensors: {} }));
  const castServer = tls.createServer(cert, (s) => {
    let buf = Buffer.alloc(0); s.on('error', () => {});
    s.on('data', (d) => { buf = Buffer.concat([buf, d]); while (buf.length > 4 && buf.length >= 4 + buf.readUInt32BE(0)) {
      const m = castUnpack(buf.subarray(4, 4 + buf.readUInt32BE(0))); buf = buf.subarray(4 + buf.readUInt32BE(0));
      const { type, requestId } = m.data, say = (x) => s.write(castPack('buttercup', m.ns, { ...x, requestId }));
      if (type === 'SET_VOLUME') { cast.level = m.data.volume.level; cast.got.push(type); }
      if (type === 'PAUSE') { cast.player = 'PAUSED'; cast.got.push(type); }
      if (!requestId) continue;
      if (m.to === 'receiver-0') say({ type: 'RECEIVER_STATUS', status: { volume: { level: cast.level }, applications: [{ displayName: 'Spotify', transportId: 't1', namespaces: [{ name: 'urn:x-cast:com.google.cast.media' }] }] } });
      else say({ type: 'MEDIA_STATUS', status: [{ mediaSessionId: 7, playerState: cast.player, media: { metadata: { title: 'Song', artist: 'Singer' } } }] });
    } });
  });
  const info = () => ({ system: { get_sysinfo: { deviceId: 'K1', alias: 'Reading lamp', model: 'HS103(US)', relay_state: plug.on, feature: 'TIM' } } });
  const kasa = net.createServer((s) => { s.on('error', () => {}); s.on('data', (d) => { const m = JSON.parse(unscramble(d.subarray(4))); let r = info(); if (m.system.set_relay_state) { plug.on = m.system.set_relay_state.state; r = { system: { set_relay_state: { err_code: 0 } } }; } const b = scramble(JSON.stringify(r)), l = Buffer.alloc(4); l.writeUInt32BE(b.length); s.write(l); setTimeout(() => s.write(b), 5); }); });
  const servers = { roku, wled, shelly, sonos, hue, cast: castServer, kasa }, port = {};
  for (const [k, s] of Object.entries(servers)) port[k] = await listen(s);

  const udp = async (reply) => { const s = dgram.createSocket('udp4'); s.on('message', (m, r) => { for (const x of reply(m)) s.send(x, r.port, r.address); }); await new Promise((r) => s.bind(0, '127.0.0.1', r)); stops.push(() => s.close()); return ['127.0.0.1', s.address().port]; };
  const mdns = await udp(() => [answer('Chromecast-1', '_googlecast._tcp', port.cast, { id: 'c1', fn: 'Kitchen speaker', md: 'Nest Mini' }), answer('Grp', '_googlecast._tcp', 1, { id: 'g', md: 'Google Cast Group' }), answer('Hue', '_hue._tcp', port.hue, { bridgeid: 'AB' }), answer('wled-x', '_wled._tcp', port.wled, { mac: 'mm' }), answer('shellyplus1-aa', '_shelly._tcp', port.shelly), answer('Printer', '_http._tcp', 80), answer('Tag', '_hap._tcp', 80, { id: 'h1', md: 'Thing' }), Buffer.from('junk')]);
  const ssdp = await udp((m) => { const st = /\nST: (.*)\r/.exec(m)[1]; return st === 'roku:ecp' ? [Buffer.from(`HTTP/1.1 200 OK\r\nST: ${st}\r\nUSN: uuid:roku:ecp:R1\r\nLOCATION: http://10.0.0.9:${port.roku}/\r\n\r\n`)] : st.includes('ZonePlayer') ? [Buffer.from(`HTTP/1.1 200 OK\r\nST: ${st}\r\nUSN: uuid:S1::x\r\nLOCATION: http://127.0.0.1:${port.sonos}/xml/device_description.xml\r\n\r\n`)] : []; });
  const kasaUdp = await udp(() => [scramble(JSON.stringify(info()))]);
  const search = async () => (await discover({ wait: 300, addresses: ['127.0.0.1'], mdns, ssdp, kasa: kasaUdp })).map((x) => (x.kind === 'kasa' ? { ...x, port: port.kasa } : x));

  const a = await createButtercup({ dataDir: join(dir, 'data'), log: () => {}, search, options: { wifi: { every: 100 } } }), base = `http://127.0.0.1:${await listen(a.server)}`;
  t.after(async () => { await a.close(); for (const s of Object.values(servers)) { s.close(); s.closeAllConnections?.(); } stops.forEach((f) => f()); });
  const post = async (p, b) => { const r = await fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return [r.status, await r.json()]; };

  const [, { found }] = await post('/api/scan', {});
  assert.deepEqual(found.map((x) => x.kind).sort(), ['cast', 'homekit', 'hue', 'kasa', 'roku', 'shelly', 'sonos', 'wled']);
  assert.equal(found.find((x) => x.kind === 'cast').name, 'Kitchen speaker');
  assert.ok(found.every((x) => !('host' in x)));
  assert.equal((await post('/api/wifi', { ids: found.map((x) => x.id) }))[1].count, 6); // not Hue (unpaired) nor HomeKit
  assert.match((await post('/api/wifi', { pair: 'hue:ab' }))[1].error, /Press the round button/);
  pressed = true;
  assert.equal((await post('/api/wifi', { pair: 'hue:ab' }))[1].count, 7);
  await until(() => a.home.devices.size === 8, 'all devices read');

  const by = (name) => [...a.home.devices.values()].find((d) => d.name === name), set = async (name, s) => { const [code, r] = await post('/api/op', { op: 'set', args: { id: by(name).id, set: s } }); assert.equal(code, 200, r.error); };
  const roomOf = (n) => a.home.rooms.find((r) => r.id === by(n).room).name;
  assert.deepEqual([roomOf('Den TV'), roomOf('Den Sonos'), roomOf('Bedside')], ['Den', 'Den', 'Bedroom']);
  assert.deepEqual([by('Den TV').state.title, by('Den TV').state.playing], ['Net & Co', true]);
  assert.deepEqual([by('Den Sonos').state.title, by('Den Sonos').state.artist, by('Den Sonos').state.volume], ['Blue', 'Joni', 18]);
  assert.deepEqual([by('Kitchen speaker').state.title, by('Kitchen speaker').state.volume], ['Song', 30]);
  assert.deepEqual([by('Bedside').state.brightness, by('Bedside').state.kelvin], [50, 2732]);
  assert.equal(by('Porch').state.watts, 4.5);
  assert.equal(by('Reading lamp').type, 'light');

  await set('Kitchen speaker', { volume: 55 }); await set('Kitchen speaker', { playing: false });
  assert.deepEqual([cast.level, cast.got], [0.55, ['SET_VOLUME', 'PAUSE']]);
  await set('Reading lamp', { on: true }); assert.equal(plug.on, 1);
  await set('Den TV power', { on: false }); await set('Den Sonos', { playing: true }); await set('Porch', { on: true }); await set('Shelf glow', { rgb: 0x00ff00 }); await set('Bedside', { brightness: 100 });
  const sent = JSON.stringify(log);
  for (const want of ['/keypress/PowerOff', '"Play"', '/rpc/Switch.Set?id=0&on=true', '[0,255,0]', '/api/u1/lights/3/state', '\\"bri\\":254']) assert.ok(sent.includes(want), want);

  kasa.close(); kasaUdp.length = 0;
  await until(() => by('Reading lamp')?.available === false, 'an unplugged device shows offline');
  assert.match((await post('/api/op', { op: 'set', args: { id: by('Reading lamp').id, set: { on: false } } }))[1].error, /offline/);
  assert.equal((await post('/api/connect', { kind: 'wifi', remove: true }))[0], 200);
  assert.equal(a.home.drivers, null);
});
test.after(() => rmSync(dir, { recursive: true, force: true }));
