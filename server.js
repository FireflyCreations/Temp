import { createServer } from 'node:http';
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Home, HomeError } from './public/engine.js';
import { demoHome } from './public/demo.js';
import { HomeAssistant } from './lib/homeassistant.js';
import { Govee } from './lib/govee.js';
import { Wifi, pairHue } from './lib/wifi.js';
import { discover } from './lib/discover.js';

const ROOT = dirname(fileURLToPath(import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const LOOPBACK = ['127.0.0.1', 'localhost', '::1'];
const same = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

const FILES = new Set(readdirSync(join(ROOT, 'public')).filter((f) => TYPES[extname(f)]));
const DRIVERS = { wifi: Wifi, govee: Govee, homeassistant: HomeAssistant };

// What each service needs before it can be tried.
function checkConnection(kind, x) {
  const word = (v, what) => { if (typeof v !== 'string' || !/^[\x21-\x7e]{8,4000}$/.test(v.trim())) throw new HomeError(`Paste ${what}`); return v.trim(); };
  if (kind === 'govee') return { key: word(x.key, 'the Govee API key'), unit: x.unit === 'C' ? 'C' : 'F' };
  if (kind === 'homeassistant') {
    let url;
    try { url = new URL(x.url); } catch { /* reported below */ }
    if (!url || !/^https?:$/.test(url.protocol)) throw new HomeError('Give the Home Assistant address, such as http://homeassistant.local:8123');
    return { url: url.origin, token: word(x.token, 'the Home Assistant token') };
  }
  throw new HomeError('Unknown service');
}

// `connections` come from the environment and win over ones added on the page.
// `options` reaches the drivers, so tests can point them at stand-in servers.
export async function createButtercup({ dataDir = join(ROOT, 'data'), password = '', connections: fixed = {}, options = {}, search = discover, tickMs = 2000, log = console.log } = {}) {
  // A damaged file stops the start rather than being silently replaced.
  const read = async (f) => (existsSync(join(dataDir, f)) ? JSON.parse(await readFile(join(dataDir, f), 'utf8')) : null);
  const write = async (f, data) => {
    await mkdir(dataDir, { recursive: true });
    await writeFile(join(dataDir, f + '.tmp'), JSON.stringify(data), { mode: 0o600 });
    // A virus checker can hold a new file for a moment on Windows.
    for (let i = 0; ; i++) try { return await rename(join(dataDir, f + '.tmp'), join(dataDir, f)); } catch (e) { if (i >= 5) throw e; await new Promise((r) => setTimeout(r, 100 * (i + 1))); }
  };
  let added = (await read('connections.json')) ?? {};
  let found = [], searching = null;
  const wifiSearch = () => (searching ??= search().finally(() => { searching = null; }));
  const extras = { wifi: { find: wifiSearch, moved: async (devices) => { added = { ...added, wifi: { devices } }; await write('connections.json', added).catch((e) => log(e.message)); } } };
  let home, file, writing = Promise.resolve(), timer = null;
  const save = () => { const h = home, f = file; return (writing = writing.then(() => write(f, h)).catch((e) => log(`Could not save: ${e.message}`))); };

  const clients = new Set();
  const onPatch = (patch) => {
    const msg = `data: ${JSON.stringify(patch)}\n\n`;
    for (const res of clients) res.write(msg);
    // Choices are saved quickly; readings, which never stop, once a minute.
    const quick = Object.keys(patch).some((k) => ['settings', 'scenes', 'routines', 'alarm', 'alerts', 'log', 'reset', 'hasPin'].includes(k));
    if (quick && timer?.slow) { clearTimeout(timer.t); timer = null; }
    timer ??= { slow: !quick, t: setTimeout(() => { timer = null; save(); }, quick ? 500 : 60_000) };
  };
  const snapshot = () => ({ ...home.snapshot(), canSignOut: !!password, canConnect: true, fixed: Object.keys(fixed) });

  // The sample house and the real one are saved apart, so neither overwrites the other.
  const open = async () => {
    const all = { ...added, ...fixed }, kinds = Object.keys(all);
    if (home) { clearTimeout(timer?.t); timer = null; for (const d of Object.values(home.drivers ?? {})) d.stop(); await save(); }
    const drivers = kinds.length ? Object.fromEntries(kinds.map((k) => [k, new DRIVERS[k]({ ...all[k], ...extras[k], ...options[k], log })])) : null;
    file = drivers ? 'home.json' : 'sample.json';
    home = new Home({ saved: await read(file), seed: drivers ? null : demoHome, drivers });
    home.onPatch(onPatch);
    onPatch({ reset: snapshot() });
    for (const d of Object.values(drivers ?? {})) d.start(home);
  };
  await open();
  const ticker = setInterval(() => home.tick(), tickMs);
  const beat = setInterval(() => { for (const res of clients) res.write(': still here\n\n'); }, 25_000);

  const sessions = new Map();
  let wrong = { count: 0, until: 0 };
  const cookie = (req) => /(?:^|;\s*)buttercup=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1];
  const signedIn = (req) => !password || (sessions.get(cookie(req)) ?? 0) > Date.now();

  const json = (res, code, body) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(body)); };
  const body = async (req) => {
    if (!/^application\/json/.test(req.headers['content-type'] ?? '')) throw new HomeError('Send JSON');
    let s = '';
    for await (const c of req) if ((s += c).length > 200_000) throw new HomeError('Too much data');
    try { return JSON.parse(s); } catch { throw new HomeError('Send JSON'); }
  };

  const server = createServer(async (req, res) => {
    try {
      res.setHeader('x-content-type-options', 'nosniff');
      res.setHeader('x-frame-options', 'DENY');
      res.setHeader('referrer-policy', 'no-referrer');
      res.setHeader('content-security-policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'");
      const host = req.headers.host ?? '', path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      // With no password only this computer may ask, and only by its own name:
      // otherwise any web page could reach in by pointing its domain here.
      if (!password && !LOOPBACK.includes(host.replace(/:\d+$/, '').replace(/^\[|\]$/g, ''))) return json(res, 403, { error: 'Set BUTTERCUP_PASSWORD to open Buttercup from other devices' });
      if (req.method === 'POST' && req.headers.origin && new URL(req.headers.origin).host !== host) return json(res, 403, { error: 'Request came from another site' });

      if (path === '/api/login' && req.method === 'POST') {
        if (Date.now() < wrong.until) return json(res, 429, { error: 'Too many tries. Wait a minute.' });
        const { password: given } = await body(req);
        if (!password || !same(String(given ?? ''), password)) {
          if (++wrong.count >= 5) wrong = { count: 0, until: Date.now() + 60_000 };
          return json(res, 401, { error: 'That password is not right' });
        }
        wrong.count = 0;
        const id = randomBytes(24).toString('base64url');
        sessions.set(id, Date.now() + 30 * 864e5);
        const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
        res.setHeader('set-cookie', `buttercup=${id}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000${secure}`);
        return json(res, 200, {});
      }
      if (path.startsWith('/api/')) {
        if (!signedIn(req)) return json(res, 401, { error: 'Sign in first' });
        if (path === '/api/logout' && req.method === 'POST') { sessions.delete(cookie(req)); return json(res, 200, {}); }
        if (path === '/api/me') return json(res, 200, {});
        if (path === '/api/events' && req.method === 'GET') {
          res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });
          res.write(`data: ${JSON.stringify({ reset: snapshot() })}\n\n`);
          clients.add(res);
          req.on('close', () => clients.delete(res));
          return;
        }
        if (path === '/api/op' && req.method === 'POST') {
          const { op, args } = (await body(req)) ?? {};
          return json(res, 200, await home.dispatch(op, args));
        }
        // The page names devices only by id: addresses always come from our own search.
        if (path === '/api/scan' && req.method === 'POST') {
          await body(req);
          const have = added.wifi?.devices ?? [];
          found = await wifiSearch();
          return json(res, 200, { found: found.map(({ id, kind, name, what, can, pair }) => ({ id, kind, name: have.find((d) => d.id === id)?.name ?? name, what, can, pair: !!pair && !have.some((d) => d.id === id), added: have.some((d) => d.id === id) })) });
        }
        if (path === '/api/wifi' && req.method === 'POST') {
          const { ids, pair } = (await body(req)) ?? {}, have = added.wifi?.devices ?? [];
          let devices;
          if (pair) {
            const f = found.find((x) => x.id === pair && x.pair);
            if (!f) throw new HomeError('Search again first');
            devices = [...have.filter((d) => d.id !== f.id), { id: f.id, kind: f.kind, name: f.name, host: f.host, port: f.port, user: await pairHue(f) }];
          } else {
            if (!Array.isArray(ids)) throw new HomeError('Choose at least one device');
            // Anything added before that did not answer this time is kept.
            const old = have.filter((d) => ids.includes(d.id) || !found.some((f) => f.id === d.id));
            devices = [...old, ...found.filter((f) => ids.includes(f.id) && f.can && !f.pair && !old.some((d) => d.id === f.id)).map(({ id, kind, name, host, port }) => ({ id, kind, name, host, port }))];
          }
          const { wifi, ...rest } = added;
          added = devices.length ? { ...rest, wifi: { devices } } : rest;
          await write('connections.json', added);
          await open();
          return json(res, 200, { count: devices.length });
        }
        if (path === '/api/connect' && req.method === 'POST') {
          const { kind, ...x } = (await body(req)) ?? {};
          if (Object.hasOwn(fixed, kind)) throw new HomeError(`${DRIVERS[kind].title} is set in the .env file. Change it there.`);
          if (x.remove) { const { [kind]: gone, ...rest } = added; added = rest; }
          else added = { ...added, [kind]: checkConnection(kind, x) };
          await write('connections.json', added);
          await open();
          return json(res, 200, {});
        }
        if (path.startsWith('/api/camera/') && req.method === 'GET' && home.drivers?.homeassistant) {
          const id = path.slice(12);
          if (home.devices.get(id)?.type !== 'camera') return json(res, 404, { error: 'No such camera' });
          const r = await home.drivers.homeassistant.camera(id), type = r.headers.get('content-type') ?? '';
          if (!r.ok || !type.startsWith('image/')) return json(res, 502, { error: 'No picture from the camera' });
          res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
          return res.end(Buffer.from(await r.arrayBuffer()));
        }
        return json(res, 404, { error: 'Not found' });
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Not allowed' });
      const rel = path === '/' ? 'index.html' : path.slice(1);
      if (!FILES.has(rel)) return json(res, 404, { error: 'Not found' });
      let data = await readFile(join(ROOT, 'public', rel));
      if (rel === 'index.html') data = data.toString().replace('name="buttercup-mode" content="browser"', 'name="buttercup-mode" content="server"');
      res.writeHead(200, { 'content-type': TYPES[extname(rel)], 'cache-control': 'no-cache' });
      res.end(data);
    } catch (e) {
      if (res.headersSent) return res.end();
      // Problems a person can act on are shown; anything else stays in the log.
      const known = e instanceof HomeError;
      if (!known) log(e);
      json(res, known ? 400 : e instanceof URIError ? 400 : 500, { error: known ? e.message : 'Something went wrong' });
    }
  });

  const close = async () => {
    clearInterval(ticker); clearInterval(beat); clearTimeout(timer?.t);
    for (const d of Object.values(home.drivers ?? {})) d.stop();
    for (const c of clients) c.end();
    await save();
    await new Promise((r) => { server.close(r); server.closeAllConnections(); });
  };
  return { server, get home() { return home; }, close };
}

// Windows may spell the same drive as C: or c:.
if (process.argv[1] && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()) {
  const envFile = join(ROOT, '.env');
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const { GOVEE_API_KEY, GOVEE_UNIT, HA_URL, HA_TOKEN, BUTTERCUP_PASSWORD = '', HOST = '127.0.0.1', PORT = '8420', DATA_DIR } = process.env;
  if (!!HA_URL !== !!HA_TOKEN) { console.error('Set both HA_URL and HA_TOKEN, or neither.'); process.exit(1); }
  if (!LOOPBACK.includes(HOST) && !BUTTERCUP_PASSWORD) { console.error(`HOST=${HOST} lets other devices in. Set BUTTERCUP_PASSWORD as well: this page can unlock doors.`); process.exit(1); }
  const connections = {
    ...(GOVEE_API_KEY ? { govee: checkConnection('govee', { key: GOVEE_API_KEY, unit: GOVEE_UNIT }) } : {}),
    ...(HA_URL ? { homeassistant: checkConnection('homeassistant', { url: HA_URL, token: HA_TOKEN }) } : {}),
  };
  const app = await createButtercup({ password: BUTTERCUP_PASSWORD, connections, ...(DATA_DIR ? { dataDir: DATA_DIR } : {}) });
  const show = () => { if (process.env.BUTTERCUP_OPEN === '1' && process.platform === 'win32') spawn('cmd', ['/c', 'start', '', `http://localhost:${PORT}`], { stdio: 'ignore' }); };
  app.server.on('error', async (e) => {
    if (e.code !== 'EADDRINUSE') throw e;
    console.error(`Buttercup seems to be running already, at http://localhost:${PORT}`);
    show();
    process.exit(3);
  });
  app.server.listen(Number(PORT), HOST, () => { show(); console.log(`Buttercup is at http://${LOOPBACK.includes(HOST) ? 'localhost' : HOST}:${PORT} (${app.home.drivers ? Object.keys(app.home.drivers).join(', ') : 'sample house'})`); });
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => app.close().then(() => process.exit(0)));
}
