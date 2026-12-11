// Push notifications, the browser side. Three moving parts:
//   1. Permission: the browser asks "Allow notifications?" (only after a tap).
//   2. Subscription: the browser asks ITS push service (Google/Apple/Mozilla) for an address for
//      this device, signed up with our public VAPID key → { endpoint, keys }.
//   3. We send that address to our server, which uses it to send pushes later.
// The service worker (public/push-sw.js) shows the notifications when they arrive.
import { getPushConfig, removePushSubscription, savePushSubscription } from '../api/push.js';

/** Apple devices are special: push only works in the INSTALLED app (Home Screen), iOS 16.4+. */
function isAppleMobile() {
  // iPadOS pretends to be a Mac, but Macs don't have touch screens.
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function isInstalledApp() {
  return window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
}

/**
 * What this browser can do:
 *   'ready'       → can turn on notifications
 *   'install'     → iPhone/iPad: add the app to the Home Screen first
 *   'unsupported' → this browser has no push at all
 */
export function pushSupport() {
  const hasApis = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (isAppleMobile() && !isInstalledApp()) return 'install';
  return hasApis ? 'ready' : 'unsupported';
}

// The public key arrives as base64url text; the browser wants raw bytes.
function base64UrlToBytes(text) {
  const base64 = (text + '='.repeat((4 - (text.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

function sameKey(buffer, bytes) {
  if (!buffer) return false;
  const current = new Uint8Array(buffer);
  return current.length === bytes.length && current.every((value, i) => value === bytes[i]);
}

/** The ACTIVE service worker registration, or null (none, e.g. in `npm run dev`). */
async function getRegistration() {
  const giveUpAfter = (ms) => new Promise((resolve) => setTimeout(() => resolve(null), ms));
  const registration = await navigator.serviceWorker.getRegistration();
  // On a first visit it registers just after the page loads, and a new one may still be
  // installing, so wait a little. In `npm run dev` there is none at all: give up after 3 s.
  return Promise.race([navigator.serviceWorker.ready, giveUpAfter(registration ? 10000 : 3000)]);
}

/** Is the service worker (which shows the notifications) running? */
export async function hasServiceWorker() {
  return 'serviceWorker' in navigator && Boolean(await getRegistration());
}

let configPromise = null;
/** The server's push settings, fetched once per page load. */
export function loadPushConfig() {
  configPromise ??= getPushConfig().catch((error) => {
    configPromise = null; // try again next time
    throw error;
  });
  return configPromise;
}

/** This device's current subscription (or null). */
export async function getDeviceSubscription() {
  if (pushSupport() !== 'ready') return null;
  const registration = await getRegistration();
  return registration ? registration.pushManager.getSubscription() : null;
}

/**
 * Turns notifications on for this device. Call it from a tap (browsers require that for the
 * "Allow notifications?" question).
 * Returns 'on' | 'off' (closed the question without answering) | 'denied' | 'no-service-worker' | 'server-off'.
 */
export async function turnOnPush() {
  const config = await loadPushConfig();
  if (!config.enabled) return 'server-off';

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off';

  const registration = await getRegistration();
  if (!registration) return 'no-service-worker';

  const key = base64UrlToBytes(config.publicKey);
  let subscription = await registration.pushManager.getSubscription();
  // Signed up with an OLD key (the server's keys were changed)? Then that address is useless.
  if (subscription && !sameKey(subscription.options.applicationServerKey, key)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  // userVisibleOnly: true = we promise every push shows a notification (browsers require it).
  subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  await savePushSubscription(subscription.toJSON());
  return 'on';
}

/** Turns notifications off for this device: the server forgets it, then the browser does. */
export async function turnOffPush() {
  const subscription = await getDeviceSubscription();
  if (!subscription) return;
  try {
    await removePushSubscription(subscription.endpoint);
  } finally {
    await subscription.unsubscribe(); // even if the server call failed, stop receiving here
  }
}

/**
 * Called when a student opens the app (and on Settings): if this device already has
 * notifications on, make sure the server has its CURRENT address under THIS account.
 * Fixes: an address the browser renewed, the server's keys changed, or a deleted device.
 * Never asks for permission and never throws.
 */
export async function syncPushSubscription() {
  try {
    if (pushSupport() !== 'ready' || Notification.permission !== 'granted') return;
    const subscription = await getDeviceSubscription();
    if (!subscription) return;
    const config = await loadPushConfig();
    if (!config.enabled) return;
    if (!sameKey(subscription.options.applicationServerKey, base64UrlToBytes(config.publicKey))) {
      await turnOnPush(); // permission is already granted, so this doesn't ask again
      return;
    }
    await savePushSubscription(subscription.toJSON());
  } catch {
    /* a nice extra: never break the app over it */
  }
}

/** Are push notifications on for THIS device? (Then the app skips its own duplicate alerts.) */
export async function isPushOnHere() {
  try {
    return pushSupport() === 'ready' && Notification.permission === 'granted' && Boolean(await getDeviceSubscription());
  } catch {
    return false;
  }
}

/**
 * Calls `callback(kind)` when a push arrives while the app is open (the service worker tells the
 * page instead of showing a notification, see push-sw.js). Returns a function that stops listening.
 */
export function onPushMessage(callback) {
  if (!('serviceWorker' in navigator)) return () => {};
  const listener = (event) => {
    if (event.data?.type === 'push') callback(event.data.kind);
  };
  navigator.serviceWorker.addEventListener('message', listener);
  return () => navigator.serviceWorker.removeEventListener('message', listener);
}

/**
 * A friendly message for errors that come from the BROWSER (not from our server).
 * Returns null for anything else, so the caller can use its normal server-error message.
 */
export function describePushError(error) {
  if (error?.isAxiosError || !error?.name) return null;
  console.warn('[push]', error.name, error.message); // the real reason, for developers (no secrets in it)
  if (error.name === 'NotAllowedError') return 'Notifications are blocked for this site. Allow them in your browser settings and try again.';
  // "Registration failed - push service error": the browser couldn't get an address from its push service.
  if (error.name === 'AbortError' || /push service/i.test(error.message)) {
    if ('brave' in navigator) {
      return 'Brave blocks push notifications by default. Turn on Settings → Privacy and security → “Use Google services for push messaging”, restart Brave, and try again.';
    }
    return 'This browser couldn’t set up notifications (its push service refused). Check that it allows push messages, or try Chrome.';
  }
  return `Couldn’t turn on notifications (${error.message || error.name}).`;
}

/**
 * The login ended WITHOUT a proper logout (it expired, or this account is gone), or a supporter
 * logged in on a device a student used before: stop receiving the old account's pushes here.
 * Browser side only — we can't ask the server as that user anymore; the server deletes the address
 * by itself the next time the push service answers "gone". Never throws.
 */
export async function dropDeviceSubscription() {
  try {
    const subscription = await getDeviceSubscription();
    await subscription?.unsubscribe();
  } catch {
    /* nothing to drop, or no service worker */
  }
}

/** At logout: remove this device, so the next person who logs in here doesn't get our pushes. */
export async function forgetDeviceOnLogout() {
  try {
    await Promise.race([turnOffPush(), new Promise((resolve) => setTimeout(resolve, 5000))]);
  } catch {
    /* logging out must always work */
  }
}
