// TEMPORARY (2027-01-02): remove once "trust proxy" in app.js is set correctly.
//
// Opening /api/health?ipcheck=1 writes one log line that shows which "stations" (Vercel, Render…) a
// request passed on its way to us, so we know which address in the list is the visitor's:
//   [ipcheck] stations count=3 list="1:public(49.36.x.x) 2:public(76.76.x.x) 3:private(10.28.x.x)" …
// Only half of each address is written. Every other request is left alone.
import { BlockList, isIP } from 'node:net';
import { logEvent } from '../utils/logger.js';

const MAX_LINES = 60; // per server start, so nobody can flood the log with it
let written = 0;

const privateRanges = new BlockList();
for (const [address, bits] of [['10.0.0.0', 8], ['172.16.0.0', 12], ['192.168.0.0', 16], ['127.0.0.0', 8], ['100.64.0.0', 10]]) privateRanges.addSubnet(address, bits, 'ipv4');
for (const [address, bits] of [['fc00::', 7], ['fe80::', 10], ['::1', 128]]) privateRanges.addSubnet(address, bits, 'ipv6');

/** '49.36.12.7' → 'public(49.36.x.x)' */
export function describe(value) {
  const ip = String(value).trim().replace(/^::ffff:(?=\d+\.)/i, '');
  const version = isIP(ip);
  if (!version) return 'not-an-ip';
  const half = version === 4 ? `${ip.split('.').slice(0, 2).join('.')}.x.x` : `${ip.split(':').slice(0, 2).join(':')}:x`;
  return `${privateRanges.check(ip, version === 4 ? 'ipv4' : 'ipv6') ? 'private' : 'public'}(${half})`;
}

export function ipCheck(req, res, next) {
  if (req.query.ipcheck === '1' && written < MAX_LINES) {
    written += 1;
    const stations = (req.get('x-forwarded-for') ?? '').split(',').map((part) => part.trim()).filter(Boolean);
    // Some stations also send the visitor's address in a header of their own: which one in the list is it?
    const sameAs = (header) => {
      const value = req.get(header);
      if (!value) return undefined;
      const place = stations.indexOf(value.trim()) + 1;
      return place ? `station-${place}` : describe(value);
    };
    logEvent('info', 'ipcheck', 'stations', {
      count: stations.length,
      list: stations.slice(-7).map((ip, i) => `${Math.max(0, stations.length - 7) + i + 1}:${describe(ip)}`).join(' '),
      used: describe(req.ip), // what our limits count by today
      last: describe(req.socket.remoteAddress),
      cf: sameAs('cf-connecting-ip'),
      trueClient: sameAs('true-client-ip'),
      real: sameAs('x-real-ip'),
      vercelFor: sameAs('x-vercel-forwarded-for'),
      viaVercel: req.get('x-vercel-id') ? 'yes' : 'no',
      req: req.id,
    });
  }
  next();
}
