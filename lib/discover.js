// Finds devices on the home network by asking the three ways they answer:
// mDNS, SSDP and TP-Link's own broadcast. Replies come straight back to us.
import dgram from 'node:dgram';
import { networkInterfaces } from 'node:os';
import { scramble, unscramble } from './wifi.js';

const SERVICES = ['_googlecast._tcp', '_hue._tcp', '_wled._tcp', '_shelly._tcp', '_http._tcp', '_matter._tcp', '_hap._tcp', '_airplay._tcp'];
const SSDP = { roku: 'roku:ecp', sonos: 'urn:schemas-upnp-org:device:ZonePlayer:1', samsung: 'urn:samsung.com:device:RemoteControlReceiver:1' };

export function mdnsQuery(names) {
  const head = Buffer.alloc(12);
  head.writeUInt16BE(names.length, 4);
  return Buffer.concat([head, ...names.map((n) => Buffer.concat([...`${n}.local`.split('.').map((l) => Buffer.from([l.length, ...Buffer.from(l)])), Buffer.from([0, 0, 12, 0x80, 1])]))]);
}

// Service instances in one mDNS packet: { name, service, port, txt }.
export function mdnsParse(b) {
  const name = (at) => {
    const out = []; let next = null, hops = 0;
    for (;;) {
      const n = b[at];
      if (n === undefined) throw new Error('short packet');
      if (n >= 192) { if (++hops > 20) throw new Error('pointer loop'); next ??= at + 2; at = (n & 63) << 8 | b[at + 1]; continue; }
      at++;
      if (!n) return { labels: out, next: next ?? at };
      if (at + n > b.length) throw new Error('short packet');
      out.push(b.toString('utf8', at, at + n)); at += n;
    }
  };
  const found = new Map(), get = (labels) => { const k = labels.join('.').toLowerCase(); if (!found.has(k)) found.set(k, { name: labels[0], service: labels.slice(1, 3).join('.').toLowerCase(), port: 0, txt: {} }); return found.get(k); };
  let at = 12;
  for (let i = b.readUInt16BE(4); i > 0; i--) at = name(at).next + 4;
  for (let i = b.readUInt16BE(6) + b.readUInt16BE(8) + b.readUInt16BE(10); i > 0; i--) {
    const { labels, next } = name(at), type = b.readUInt16BE(next), len = b.readUInt16BE(next + 8), data = next + 10;
    at = data + len;
    if (at > b.length) throw new Error('short packet');
    if (type === 12 && labels[0]?.startsWith('_') && !labels.includes('_dns-sd')) get(name(data).labels);
    if (type === 33) get(labels).port = b.readUInt16BE(data + 4);
    if (type === 16) for (let p = data; p < at; p += b[p] + 1) { const s = b.toString('utf8', p + 1, Math.min(at, p + 1 + b[p])), eq = s.indexOf('='); if (eq > 0) get(labels).txt[s.slice(0, eq).toLowerCase()] = s.slice(eq + 1); }
  }
  return [...found.values()].filter((x) => x.service);
}

// `can` means Buttercup can control it; the rest are listed so nobody wonders.
function fromMdns({ name, service, port, txt }, host) {
  switch (service) {
    case '_googlecast._tcp': return txt.md === 'Google Cast Group' || !txt.id ? null : { kind: 'cast', id: txt.id, name: txt.fn || name, what: txt.md || 'Google Cast', host, port: port || 8009, can: true };
    case '_hue._tcp': return { kind: 'hue', id: (txt.bridgeid || name).toLowerCase(), name: 'Philips Hue bridge', what: 'Brings in all its lights', host, port: port || 443, can: true, pair: true };
    case '_wled._tcp': return { kind: 'wled', id: txt.mac || name, name, what: 'WLED light', host, port: port || 80, can: true };
    case '_shelly._tcp': case '_http._tcp': return /^shelly/i.test(name) ? { kind: 'shelly', id: name.toLowerCase(), name, what: 'Shelly', host, port: port || 80, can: true } : null;
    case '_airplay._tcp': return { kind: 'airplay', id: txt.deviceid || name, name, what: txt.model || 'AirPlay device', host, can: false };
    case '_hap._tcp': return { kind: 'homekit', id: txt.id || name, name, what: txt.md || 'HomeKit accessory', host, can: false };
    case '_matter._tcp': return { kind: 'matter', id: name, name: 'Matter device', what: 'Can join Home Assistant', host, can: false };
    default: return null;
  }
}

const isPrivate = (a) => /^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a);

export async function discover({ wait = 4500, addresses, mdns = ['224.0.0.251', 5353], ssdp = ['239.255.255.250', 1900], kasa = [null, 9999] } = {}) {
  const nets = addresses ? addresses.map((address) => ({ address, broadcast: '127.0.0.1' }))
    : Object.values(networkInterfaces()).flat().filter((n) => n.family === 'IPv4' && !n.internal && isPrivate(n.address)).map((n) => {
      const ip = n.address.split('.'), mask = n.netmask.split('.');
      return { address: n.address, broadcast: ip.map((x, i) => (x & mask[i]) | (~mask[i] & 255)).join('.') };
    });
  const found = new Map(), asks = [];
  const add = (x) => { if (x && !found.has(`${x.kind}:${x.id}`)) found.set(`${x.kind}:${x.id}`, { ...x, id: `${x.kind}:${x.id}` }); };
  const ask = async (net, onReply, packets, setup) => {
    const s = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    asks.push(s);
    s.on('error', () => {}); // one unusable adapter (a VPN, say) must not stop the others
    s.on('message', (m, r) => { if (!isPrivate(r.address)) return; try { onReply(m, r.address); } catch { /* not for us */ } });
    await new Promise((r) => { s.once('error', r); s.bind(0, net.address, r); });
    try { setup?.(s); } catch { return; }
    const go = () => { for (const [data, port, to] of packets) try { s.send(data, port, to, () => {}); } catch { /* closed */ } };
    go();
    for (const t of [0.2, 0.45]) setTimeout(go, wait * t).unref();
  };
  await Promise.all(nets.flatMap((net) => [
    ask(net, (m, host) => mdnsParse(m).forEach((x) => add(fromMdns(x, host))), [[mdnsQuery(SERVICES), mdns[1], mdns[0]]], (s) => { if (!addresses) { s.setMulticastInterface(net.address); s.setMulticastTTL(255); } }),
    ask(net, (m, host) => {
      const h = Object.fromEntries(m.toString().split('\r\n').map((l) => [l.split(':')[0].toLowerCase(), l.slice(l.indexOf(':') + 1).trim()])), kind = Object.keys(SSDP).find((k) => SSDP[k] === h.st);
      if (!kind || !h.usn) return;
      const id = h.usn.replace(/^uuid:/, '').split('::')[0];
      let port = { roku: 8060, sonos: 1400 }[kind];
      try { port = Number(new URL(h.location).port) || port; } catch { /* keep the usual one */ }
      add({ kind, id, name: { roku: 'Roku', sonos: 'Sonos', samsung: 'Samsung TV' }[kind], what: { roku: 'Roku', sonos: 'Sonos speaker', samsung: 'Samsung TV' }[kind], host, port, can: kind !== 'samsung' });
    }, Object.values(SSDP).map((st) => [Buffer.from(`M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: "ssdp:discover"\r\nMX: 2\r\nST: ${st}\r\n\r\n`), ssdp[1], ssdp[0]]), (s) => { if (!addresses) { s.setMulticastInterface(net.address); s.setMulticastTTL(4); } }),
    ask(net, (m, host) => {
      const i = JSON.parse(unscramble(m)).system.get_sysinfo;
      add({ kind: 'kasa', id: i.deviceId, name: i.alias || 'Kasa device', what: `TP-Link Kasa ${i.model ?? ''}`.trim(), host, port: 9999, can: true });
    }, [[scramble('{"system":{"get_sysinfo":{}}}'), kasa[1], kasa[0] ?? net.broadcast]], (s) => s.setBroadcast(true)),
  ]));
  await new Promise((r) => setTimeout(r, wait));
  for (const s of asks) try { s.close(); } catch { /* never opened */ }
  return [...found.values()];
}
