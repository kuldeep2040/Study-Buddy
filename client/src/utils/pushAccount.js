// Push notifications and the LOGIN: what happens to this device's notifications when someone
// logs in, logs out, or the login expires.
//
// For privacy, a device stops receiving an account's pushes when that account is no longer logged
// in there (logout, expired login, a supporter logging in). But if the SAME student logs in again
// and the browser still allows notifications, we switch them back on by themselves, so a student
// doesn't silently lose notifications every time the 7-day login runs out.
// Two small notes in localStorage make that work (they hold only a user id, nothing secret):
import { getDeviceSubscription, isPushOnHere, pushSupport, syncPushSubscription, turnOffPush, turnOnPush } from './push.js';

const OWNER_KEY = 'studybuddy:pushOwner'; // the student who last used the app on this device
const RESTORE_KEY = 'studybuddy:pushRestoreFor'; // the student whose notifications WE switched off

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

/** Notifications are on here and we're about to switch them off: remember for whom. */
async function rememberForRestore() {
  const owner = readKey(OWNER_KEY);
  if (owner && (await getDeviceSubscription())) writeKey(RESTORE_KEY, owner);
}

/**
 * A student is logged in (app start or fresh login). If WE switched their notifications off on
 * this device earlier and the browser still allows them, switch them back on (no question shown:
 * the permission is already granted). Otherwise just keep the server's copy up to date.
 * Never throws.
 */
export async function syncPushForStudent(userId) {
  const restoreFor = readKey(RESTORE_KEY);
  writeKey(OWNER_KEY, userId);
  try {
    const canRestore = restoreFor === userId && pushSupport() === 'ready' && Notification.permission === 'granted';
    if (canRestore && !(await getDeviceSubscription())) {
      await turnOnPush();
    } else {
      await syncPushSubscription();
    }
    if (restoreFor === userId && (await isPushOnHere())) writeKey(RESTORE_KEY, null);
  } catch {
    /* a nice extra: never break the app over it (e.g. a browser that wants a tap first) */
  }
}

/**
 * The login ended WITHOUT a proper logout (it expired, or this account is gone), or a supporter
 * logged in on a device a student used before: stop receiving the old account's pushes here.
 * Browser side only — we can't ask the server as that user anymore; the server deletes the address
 * by itself the next time the push service answers "gone". Never throws.
 */
export async function dropDeviceSubscription() {
  try {
    await rememberForRestore();
    const subscription = await getDeviceSubscription();
    await subscription?.unsubscribe();
  } catch {
    /* nothing to drop, or no service worker */
  }
}

/** At logout: remove this device, so the next person who logs in here doesn't get our pushes. */
export async function forgetDeviceOnLogout() {
  try {
    await rememberForRestore();
    await Promise.race([turnOffPush(), new Promise((resolve) => setTimeout(resolve, 5000))]);
  } catch {
    /* logging out must always work */
  }
}
