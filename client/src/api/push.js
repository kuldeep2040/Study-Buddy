// Push notification API (students only). The browser-side work is in utils/push.js.
import { api } from './client.js';

/** → { enabled, publicKey }. `enabled` is false when the server has no VAPID keys. */
export async function getPushConfig() {
  const { data } = await api.get('/push/config');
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
