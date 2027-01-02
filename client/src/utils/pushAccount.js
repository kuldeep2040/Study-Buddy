// Push notifications and the LOGIN: what happens to this device's notifications when someone
// logs in, logs out, or the login expires.
//
// For privacy, a device stops receiving an account's pushes when that account is no longer logged
// in there (logout, expired login, a supporter logging in). But if the SAME student logs in again
// and the browser still allows notifications, we switch them back on by themselves. The same when
// the browser lost the push address on its own. So notifications never go off silently.
// Three small notes in localStorage make that work (a user id, and this device's own push address):
import { removePushSubscription } from '../api/push.js';
import { getDeviceSubscription, hasServiceWorker, pushSupport, syncPushSubscription, turnOffPush, turnOnPush } from './push.js';

const OWNER_KEY = 'studybuddy:pushOwner'; // the student who last used the app on this device
const RESTORE_KEY = 'studybuddy:pushRestoreFor'; // the student who had notifications on here and lost them
const DEVICE_KEY = 'studybuddy:pushDevice'; // "userId address": what the server has for this device

function readKey(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeKey(key, value) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    /* private mode etc.: we just won't restore */
  }
}

/** The address the server has for THIS student on this device, or null. */
function savedEndpoint(userId) {
  const [owner, endpoint] = (readKey(DEVICE_KEY) ?? '').split(' ');
  return owner === userId && endpoint ? endpoint : null;
}
function rememberDevice(userId, endpoint) {
  writeKey(DEVICE_KEY, `${userId} ${endpoint}`);
  if (readKey(RESTORE_KEY) === userId) writeKey(RESTORE_KEY, null);
}

// One after the other: e.g. "the login expired: switch off" must be finished before "logged in
// again: switch on" starts, or the phone could end up off.
let queue = Promise.resolve();
function inTurn(action) {
  queue = queue.then(action).catch(() => {}); // a nice extra: never break the app over it
  return queue;
}
/**
 * Resolves when nothing is being switched on or off right now, or after 4 s: some browsers never
 * answer, and then the "Turn on" button must still appear.
 */
export const pushSettled = () => Promise.race([queue, new Promise((resolve) => setTimeout(resolve, 4000))]);

/** Notifications are on here and we're about to switch them off: remember for whom. */
async function rememberForRestore() {
  const owner = readKey(OWNER_KEY);
  if (owner && (await getDeviceSubscription())) writeKey(RESTORE_KEY, owner);
}

async function syncNow(userId, onlyIfChanged) {
  writeKey(OWNER_KEY, userId);
  if (pushSupport() !== 'ready' || !(await hasServiceWorker())) return;

  const allowed = Notification.permission === 'granted';
  const saved = savedEndpoint(userId);
  const wasOn = Boolean(saved) || readKey(RESTORE_KEY) === userId;
  let current = allowed ? await getDeviceSubscription() : null;
  if (onlyIfChanged && (current?.endpoint ?? null) === saved && (saved || !wasOn || !allowed)) return;

  if (current) {
    await syncPushSubscription(); // keeps the server's copy up to date
  } else if (allowed && wasOn) {
    // No question is shown: the browser already allows it. If it refuses (e.g. it wants a tap
    // first), Home shows "Notifications are off" with a button.
    await turnOnPush().catch(() => {});
  }
  if (allowed) current = await getDeviceSubscription();

  if (!current && saved) writeKey(RESTORE_KEY, userId); // allowed again later → back on by itself
  // The address the server has is dead: remove it, so supporters don't see "on" when it's off.
  if (saved && saved !== current?.endpoint) {
    await removePushSubscription(saved);
    writeKey(DEVICE_KEY, null);
  }
  if (current) rememberDevice(userId, current.endpoint);
}

/**
 * A student is logged in (app start, fresh login, or back in the app): make this device and the
 * server agree. Had notifications on here before and the browser still allows them → back on.
 * onlyIfChanged: don't call the server when everything is as it was. Never throws.
 */
export function syncPushForStudent(userId, { onlyIfChanged = false } = {}) {
  return inTurn(() => syncNow(userId, onlyIfChanged));
}

/** The "Turn on" button. → see turnOnPush(); throws if the browser or the server refuses. */
export async function turnOnPushHere() {
  const result = await turnOnPush();
  const owner = readKey(OWNER_KEY);
  const subscription = result === 'on' && owner ? await getDeviceSubscription() : null;
  if (subscription) rememberDevice(owner, subscription.endpoint);
  return result;
}

/**
 * The login ended WITHOUT a proper logout (it expired, or this account is gone), or a supporter
 * logged in on a device a student used before: stop receiving the old account's pushes here.
 * Browser side only — we can't ask the server as that user anymore; the server deletes the address
 * the next time the push service answers "gone", or when this student logs in here again. Never throws.
 */
export function dropDeviceSubscription() {
  return inTurn(async () => {
    await rememberForRestore();
    const subscription = await getDeviceSubscription();
    await subscription?.unsubscribe();
  });
}

/** At logout: remove this device, so the next person who logs in here doesn't get our pushes. */
export function forgetDeviceOnLogout() {
  const forget = inTurn(async () => {
    await rememberForRestore();
    if (!(await getDeviceSubscription())) return;
    await turnOffPush();
    writeKey(DEVICE_KEY, null);
  });
  return Promise.race([forget, new Promise((resolve) => setTimeout(resolve, 5000))]); // logging out must always work
}
