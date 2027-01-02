// Web Push: save/remove a user's devices, and send them notifications.
// Step-by-step explanation: docs/push-notifications.md
//
// Golden rule (same as Telegram): push problems must NEVER break the app. sendPushToUser() never
// throws; callers run it in the background, after the real work (e.g. saving a boost) is done.
import * as webpush from 'web-push'; // v4 is an ES module with named exports (no default)
import { env, pushEnabled } from '../config/env.js';
import { PushSubscription } from '../models/PushSubscription.js';

const MAX_DEVICES_PER_USER = 10; // a user rarely has more; old ones are dropped
const PUSH_TIMEOUT_MS = 8000; // don't wait forever for Google/Apple

// The "stamp": every push we send is signed with our private key. The subject is a contact URL
// for the push services and must be https: (or mailto:). In production that's our app's address.
// Locally CLIENT_URL is http://localhost…, so we use a placeholder: Chrome/Firefox don't check
// it, and Apple (which does, and rejects localhost) can only be tested on the deployed app anyway.
const VAPID_SUBJECT = env.CLIENT_URL.startsWith('https://') ? env.CLIENT_URL : 'https://study-buddy.invalid';

// pushReady: keys present AND accepted by web-push. If setup fails, push switches off (logged)
// instead of crashing the whole server.
let pushReady = false;
if (pushEnabled) {
  try {
    webpush.setVapidDetails(VAPID_SUBJECT, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
    pushReady = true;
  } catch (error) {
    console.error(`[push] disabled, VAPID setup failed: ${error.message}`);
  }
}

// How a message actually leaves the server. A variable (not a direct call), so the automated
// tests can swap in a fake and check what WOULD be sent, without calling Google/Apple.
let deliver = (subscription, body, options) => webpush.sendNotification(subscription, body, options);
/** Tests only: replace the real sender. Returns a function that puts the real one back. */
export function setDeliverForTests(fake) {
  const real = deliver;
  deliver = fake;
  return () => {
    deliver = real;
  };
}

/** For the browser: is push on, and which public key should it subscribe with? */
export function getPushConfig() {
  return { enabled: pushReady, publicKey: pushReady ? env.VAPID_PUBLIC_KEY : null };
}

/**
 * Does this user get notifications on at least one device? → true / false, or null when push isn't set
 * up on the server. For supporters: only this yes/no leaves the server, never which or how many devices.
 * A device that blocked us without telling (e.g. in the phone settings) counts as on until the app is
 * opened there, or until the next push to it fails (see sendPushToUser).
 */
export async function hasNotificationsOn(userId) {
  if (!pushReady) return null;
  return Boolean(await PushSubscription.exists({ userId }));
}

/**
 * Saves (or updates) this device for the logged-in user. `upsert` = "update it if this address
 * exists, otherwise create it", so turning notifications on twice doesn't make two copies.
 */
export async function saveSubscription(user, subscription, userAgent = '') {
  await PushSubscription.findOneAndUpdate(
    { endpoint: subscription.endpoint },
    {
      $set: {
        userId: user.id, // ALWAYS the logged-in user, never an id from the request
        keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth },
        userAgent: String(userAgent).slice(0, 200),
      },
    },
    { upsert: true },
  );

  // Keep at most MAX_DEVICES_PER_USER: delete the oldest extra ones.
  const extra = await PushSubscription.find({ userId: user.id }).sort({ createdAt: -1 }).skip(MAX_DEVICES_PER_USER).select('_id').lean();
  if (extra.length) await PushSubscription.deleteMany({ _id: { $in: extra.map((d) => d._id) } });

  return { devices: await PushSubscription.countDocuments({ userId: user.id }) };
}

/** Removes ONE device, only if it belongs to this user (someone else's address is ignored). */
export async function removeSubscription(user, endpoint) {
  const result = await PushSubscription.deleteOne({ endpoint, userId: user.id });
  return { removed: result.deletedCount };
}

/**
 * Sends one notification to every device of this user. Never throws.
 *   message = { title, body, tag?, kind? }
 *     tag  → a new notification with the same tag REPLACES the old one (no pile-up)
 *     kind → tells our service worker what it is ('boost', 'timer'…), e.g. to skip timer
 *            alerts while the app is open on screen (the app already chimes then)
 *   options.ttlSeconds → how long Google/Apple keep trying if the phone is offline
 *                        (a "break over" alert is useless an hour later, a boost isn't)
 * → { sent, removed, failed }
 */
export async function sendPushToUser(userId, message, { ttlSeconds = 24 * 60 * 60, urgency = 'normal' } = {}) {
  const result = { sent: 0, removed: 0, failed: 0 };
  if (!pushReady) return result;

  try {
    const devices = await PushSubscription.find({ userId }).lean();
    const body = JSON.stringify({ title: message.title, body: message.body, tag: message.tag ?? 'study-buddy', kind: message.kind ?? 'info' });

    await Promise.all(
      devices.map(async (device) => {
        try {
          await deliver({ endpoint: device.endpoint, keys: device.keys }, body, { TTL: ttlSeconds, urgency, timeout: PUSH_TIMEOUT_MS });
          result.sent += 1;
          await PushSubscription.updateOne({ _id: device._id }, { $set: { lastSuccessAt: new Date() } });
        } catch (error) {
          // 404/410 = "this address no longer exists" (notifications turned off, app removed,
          // browser data cleared…). The address will never work again, so we forget it.
          if (error.statusCode === 404 || error.statusCode === 410) {
            await PushSubscription.deleteOne({ _id: device._id });
            result.removed += 1;
          } else {
            result.failed += 1;
            // Never log the endpoint or keys (they identify the device). Status + short reason only.
            console.error(`[push] send failed (HTTP ${error.statusCode ?? '-'}): ${String(error.body || error.message).slice(0, 120)}`);
          }
        }
      }),
    );
  } catch (error) {
    console.error(`[push] could not send: ${error.message}`);
  }
  return result;
}
