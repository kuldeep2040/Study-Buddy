// Settings → "Notifications": turn push on for THIS device, the 11 PM day summary on/off, and whether
// a boost's text is shown on the lock screen. `push` comes from usePushNotifications() (the page
// uses it too, for the one-line summary).
import { useState } from 'react';
import { updateSettings } from '../../api/settings.js';
import { getErrorMessage } from '../../api/client.js';
import Button from '../ui/Button.jsx';
import Alert from '../ui/Alert.jsx';
import Spinner from '../ui/Spinner.jsx';
import Switch from '../ui/Switch.jsx';

function InstallGuide() {
  return (
    <div className="space-y-2 text-sm text-ink-soft">
      <p className="font-semibold text-ink">On iPhone/iPad, notifications only work in the installed app:</p>
      <ol className="list-decimal space-y-1 pl-5">
        <li>Open this site in <strong>Safari</strong>.</li>
        <li>
          Tap <strong>Share</strong> (the square with the arrow) → <strong>Add to Home Screen</strong>.
        </li>
        <li>Open Study Buddy from your Home Screen, log in, and come back here.</li>
      </ol>
      <p className="text-muted">Needs iOS 16.4 or newer.</p>
    </div>
  );
}

const PROBLEM_TEXT = {
  denied:
    'Notifications are blocked for Study Buddy. To allow them: on a laptop, click the icon left of the address bar → Notifications → Allow. On a phone, open the browser’s site settings (or the phone’s Settings → Notifications). Then come back here.',
  unsupported: 'This browser can’t show notifications. Try Chrome, Edge, Firefox or Safari.',
  'no-service-worker': 'Notifications need the built app. Developers: run npm run build, then npm run preview.',
  'server-off': 'Notifications aren’t set up on the server yet.',
};

/** One on/off setting saved on the account (all devices). `field` = the Settings field name. */
function SettingSwitch({ field, label, description, settings, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const labelId = `setting-${field}-label`;

  async function change(next) {
    setSaving(true);
    setError('');
    try {
      onSaved(await updateSettings({ [field]: next }));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="border-t border-line pt-3">
      <div className="flex items-start gap-4">
        <div className="flex-1">
          <p id={labelId} className="text-sm font-medium text-ink-soft">
            {label}
          </p>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
        <Switch on={settings[field]} onChange={change} labelledBy={labelId} disabled={saving} className="mt-1" />
      </div>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}

export default function NotificationSettings({ push, settings, onSaved }) {
  const { status, busy, message } = push;

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">
        Get a notification when a supporter sends you a boost, when a Pomodoro round or break ends, when a session is
        stopped automatically, and a day summary at 11 PM, even when the app is closed. Turn it on separately on each device.
      </p>

      {status === 'checking' && (
        <p className="flex items-center gap-2 text-sm text-muted">
          <Spinner className="h-4 w-4 text-accent" /> Checking this device…
        </p>
      )}
      {status === 'install' && <InstallGuide />}
      {PROBLEM_TEXT[status] && <Alert tone={status === 'denied' ? 'error' : 'info'}>{PROBLEM_TEXT[status]}</Alert>}

      {status === 'off' && (
        <Button className="w-full" loading={busy} onClick={push.turnOn}>
          🔔 Turn on notifications
        </Button>
      )}
      {status === 'on' && (
        <>
          <p className="text-sm font-semibold text-success">✓ On for this device</p>
          {/* No "Turn off" button (owner's choice). The phone/browser settings can always block them. */}
          <p className="text-sm text-muted">To stop them, turn off notifications for Study Buddy in your phone or browser settings.</p>
        </>
      )}

      <Alert tone={message.tone}>{message.text}</Alert>

      <SettingSwitch
        field="nightSummaryEnabled"
        label="Day summary at 11 PM"
        description="A short look at how today went: a popup on Home, plus a notification on devices where notifications are on. Only you see it. (Applies to all your devices.)"
        settings={settings}
        onSaved={onSaved}
      />
      <SettingSwitch
        field="pushShowText"
        label="Show boost messages on the lock screen"
        description="When off, it just says “You got a boost 💪”. Open the app to read it. (Applies to all your devices.)"
        settings={settings}
        onSaved={onSaved}
      />
    </div>
  );
}
