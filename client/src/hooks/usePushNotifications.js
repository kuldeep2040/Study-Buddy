// The state of push notifications on THIS device, for Settings → Notifications.
// status:
//   'checking'          → working it out
//   'on' | 'off'        → normal states
//   'install'           → iPhone/iPad: add the app to the Home Screen first
//   'denied'            → the student blocked notifications in the browser settings
//   'unsupported'       → this browser can't do push
//   'no-service-worker' → `npm run dev` (push needs the built app)
//   'server-off'        → the server has no VAPID keys
//   'error'             → couldn't reach the server
// Re-checks when you come back to the tab (you may have changed the permission meanwhile).
import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../api/client.js';
import { sendTestPush } from '../api/push.js';
import { describePushError, getDeviceSubscription, hasServiceWorker, loadPushConfig, pushSupport, turnOffPush, turnOnPush } from '../utils/push.js';

/** One line per status, for the collapsed Settings card. */
export const PUSH_SUMMARY = {
  checking: 'Checking…',
  on: 'On for this device',
  off: 'Off on this device',
  install: 'iPhone: add the app to your Home Screen first',
  denied: 'Blocked in your browser settings',
  unsupported: "This browser can't show notifications",
  'no-service-worker': 'Needs the built app (not npm run dev)',
  'server-off': 'Not set up on the server yet',
  error: "Couldn't check",
};

async function detectStatus() {
  const support = pushSupport();
  if (support !== 'ready') return support;
  if (!(await loadPushConfig()).enabled) return 'server-off';
  if (!(await hasServiceWorker())) return 'no-service-worker';
  if (Notification.permission === 'denied') return 'denied';
  const subscription = await getDeviceSubscription();
  return subscription && Notification.permission === 'granted' ? 'on' : 'off';
}

export function usePushNotifications() {
  const [status, setStatus] = useState('checking');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ tone: 'success', text: '' });

  // Changing this number runs the check again (same idea as usePolledData's refresh).
  const [checkCount, setCheckCount] = useState(0);

  useEffect(() => {
    let ignore = false; // a late answer from an older check must not overwrite a newer one
    detectStatus()
      .then((next) => !ignore && setStatus(next))
      .catch((error) => {
        if (ignore) return;
        setStatus('error');
        setMessage({ tone: 'error', text: getErrorMessage(error) });
      });
    return () => {
      ignore = true;
    };
  }, [checkCount]);

  useEffect(() => {
    const onVisible = () => document.visibilityState === 'visible' && setCheckCount((count) => count + 1);
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  // Runs an action with a spinner and turns any error into a friendly message.
  const run = useCallback(async (action) => {
    setBusy(true);
    setMessage({ tone: 'success', text: '' });
    try {
      await action();
    } catch (error) {
      setMessage({ tone: 'error', text: describePushError(error) ?? getErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  }, []);

  const turnOn = () =>
    run(async () => {
      const result = await turnOnPush();
      setStatus(result);
      if (result === 'on') setMessage({ tone: 'success', text: 'Notifications are on for this device ✓ Try "Send a test".' });
      if (result === 'off') setMessage({ tone: 'error', text: 'Please tap "Allow" when the browser asks.' });
    });

  const turnOff = () =>
    run(async () => {
      await turnOffPush();
      setStatus('off');
      setMessage({ tone: 'success', text: 'Notifications are off for this device.' });
    });

  const sendTest = () =>
    run(async () => {
      const { sent } = await sendTestPush();
      setMessage(
        sent > 0
          ? { tone: 'success', text: 'Sent! It should pop up in a few seconds (on every device where you turned them on).' }
          : { tone: 'error', text: "It didn't reach any device. Turn notifications off and on again, then retry." },
      );
    });

  return { status, busy, message, turnOn, turnOff, sendTest };
}
