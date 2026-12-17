// Push notification API (students only). The browser-side work is in utils/push.js.
import { api } from './client.js';
import { generationOf, readFresh, writeCache } from './cache.js';

const CONFIG_KEY = 'pushConfig';
const CONFIG_FRESH_MS = 30 * 60 * 1000; // the server's keys don't change while the app is open

/** → { enabled, publicKey }. `enabled` is false when the server has no VAPID keys. Remembered 30 min. */
export async function getPushConfig() {
  const hit = readFresh(CONFIG_KEY, CONFIG_FRESH_MS);
  if (hit) return hit.data;
  const generation = generationOf(CONFIG_KEY);
  const { data } = await api.get('/push/config');
  writeCache(CONFIG_KEY, data, generation);
  return data;
}

/** Saves this device's push address on the server. `subscription` = PushSubscription.toJSON(). */
export async function savePushSubscription(subscription) {
  const { data } = await api.post('/push/subscribe', { subscription });
  return data;
}

/** Forgets this device (only ever our own; the server checks). */
export async function removePushSubscription(endpoint) {
  const { data } = await api.post('/push/unsubscribe', { endpoint }, { timeout: 5000 });
  return data;
}
