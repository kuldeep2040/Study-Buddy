// Which push "addresses" (subscription endpoints) we accept.
//
// WHY THIS MATTERS (security, "SSRF"): to send a push, OUR server makes an HTTPS request to the
// endpoint URL the browser gave us. If we accepted any URL, an attacker could "subscribe" with
// e.g. https://169.254.169.254/… or https://some-other-site/… and make our server call it.
// So we only accept the real browser push services, over https, on the normal port.

// Exact host names…
const ALLOWED_HOSTS = new Set([
  'fcm.googleapis.com', // Chrome, Android, Edge on Android, most Chromium browsers
  'updates.push.services.mozilla.com', // Firefox
  'web.push.apple.com', // Safari on Mac, iPhone/iPad (installed web app, iOS 16.4+)
]);

// …and host name endings (these services use many sub-domains).
const ALLOWED_HOST_SUFFIXES = [
  '.notify.windows.com', // Edge on Windows, e.g. wns2-par02p.notify.windows.com
  '.push.apple.com', // Apple may use other *.push.apple.com hosts
];

export const MAX_ENDPOINT_LENGTH = 1024;

/** true if `value` is an https URL on a known push service (and nothing unusual about it). */
export function isAllowedPushEndpoint(value) {
  if (typeof value !== 'string' || value.length > MAX_ENDPOINT_LENGTH) return false;

  let url;
  try {
    url = new URL(value);
  } catch {
    return false; // not a URL at all
  }

  if (url.protocol !== 'https:') return false; // never plain http
  if (url.port !== '') return false; // only the default port 443
  if (url.username || url.password) return false; // no "user:pass@" tricks

  const host = url.hostname.toLowerCase();
  // Note: endsWith('.push.apple.com') does NOT match "evil-push.apple.com.attacker.net",
  // because the host must END with the suffix, and the suffix starts with a dot.
  return ALLOWED_HOSTS.has(host) || ALLOWED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
}
