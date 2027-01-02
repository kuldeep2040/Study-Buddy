// Settings → "Notifications": turn push on for THIS device, the 11 PM day summary on/off, and whether
// a boost's text is shown on the lock screen. `push` comes from usePushNotifications() (the page
// uses it too, for the one-line summary).
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { VStack } from '@astryxdesign/core/VStack';
import FormMessage from '../ui/FormMessage.jsx';
import Icon from '../ui/Icon.jsx';
import Spinner from '../ui/Spinner.jsx';
import SettingSwitch from './SettingSwitch.jsx';

function InstallGuide() {
  return (
    <div className="grid gap-2 text-sm">
      <p className="font-semibold">On iPhone/iPad, notifications only work in the installed app:</p>
      <ol className="grid list-decimal gap-1 pl-5">
        <li>Open this site in <strong>Safari</strong>.</li>
        <li>
          Tap <strong>Share</strong> (the square with the arrow) → <strong>Add to Home Screen</strong>.
        </li>
        <li>Open Study Buddy from your Home Screen, log in, and come back here.</li>
      </ol>
      <p className="text-(--color-text-secondary)">Needs iOS 16.4 or newer.</p>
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

export default function NotificationSettings({ push, settings, onSaved }) {
  const { status, busy, message } = push;

  return (
    <VStack gap={4}>
      <p className="text-sm text-(--color-text-secondary)">
        Get a notification when a supporter sends you a boost, when a Pomodoro round or break ends, when a session is
        stopped automatically, and a day summary at 11 PM, even when the app is closed. Turn it on separately on each device.
      </p>

      {status === 'checking' && (
        <p className="flex items-center gap-2 text-sm text-(--color-text-secondary)">
          <Spinner className="h-4 w-4 text-(--color-icon-accent)" /> Checking this device…
        </p>
      )}
      {status === 'install' && <InstallGuide />}
      {PROBLEM_TEXT[status] && <Banner status={status === 'denied' ? 'error' : 'info'} title={PROBLEM_TEXT[status]} />}

      {status === 'off' && (
        <Button variant="primary" width="100%" isLoading={busy} onClick={push.turnOn} icon={<Icon name="bell" className="h-5 w-5" />} label="Turn on notifications" />
      )}
      {status === 'on' && (
        <div className="grid gap-1">
          <p className="flex items-center gap-1.5 font-semibold text-(--color-text-success)">
            <Icon name="check" className="h-5 w-5" /> On for this device
          </p>
          {/* No "Turn off" button (owner's choice). The phone/browser settings can always block them. */}
          <p className="text-sm text-(--color-text-secondary)">To stop them, turn off notifications for Study Buddy in your phone or browser settings.</p>
        </div>
      )}

      <FormMessage {...message} />

      <p className="text-sm text-(--color-text-secondary)">
        <Icon name="eye" className="mr-1.5 inline h-4 w-4 align-[-0.15em]" />
        Your supporters can see whether your notifications are on or off. They can&apos;t change it.
      </p>

      <div className="grid gap-4 border-t border-(--color-border) pt-4">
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
    </VStack>
  );
}
