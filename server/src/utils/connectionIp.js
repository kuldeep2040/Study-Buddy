// Who sent this request? On its way to us it passes 4 stations, and each one adds to the
// X-Forwarded-For header the address it got the request from (seen live, 2027-01-02):
//
//   X-Forwarded-For:  visitor , Vercel , Cloudflare , Render (inside)
//                     └ req.ip  └ connectionIp()
//
//   req.ip          the visitor ('trust proxy' = PROXY_STATIONS in app.js). Right for everyone who uses
//                   the app. But a script that skips Vercel and calls Render directly can write
//                   anything it likes there.
//   connectionIp()  the address that really connected to Render: Vercel's for everyone who uses the
//                   app, the script's OWN one if it calls Render directly. Can't be faked, because the
//                   last two stations are always added by Cloudflare and Render themselves.
//
// The IP limits use both (middleware/rateLimits.js). If the hosting changes, these numbers change.
export const PROXY_STATIONS = 4;
const STATIONS_AFTER_CONNECTION = 2; // Cloudflare, Render

export function connectionIp(req) {
  const stations = (req.get('x-forwarded-for') ?? '').split(',').map((part) => part.trim()).filter(Boolean);
  return stations.at(-1 - STATIONS_AFTER_CONNECTION) ?? req.socket.remoteAddress ?? 'unknown'; // no proxies: local
}
