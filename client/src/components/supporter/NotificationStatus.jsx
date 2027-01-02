// Does a boost reach this student while the app is closed? Notifications On / Off, and what that means
// for the supporter. `on` = null when push isn't set up on the server (then nothing is shown).
// The student is told that supporters see this (settings/SharingInfo.jsx, NotificationSettings.jsx).
import { Card } from '@astryxdesign/core/Card';
import Icon from '../ui/Icon.jsx';

export default function NotificationStatus({ on, studentName }) {
  if (typeof on !== 'boolean') return null;
  return (
    <Card data-testid="notification-status" data-on={on}>
      <div className="flex items-start gap-3">
        <Icon name={on ? 'bell' : 'bellOff'} className={`mt-0.5 h-6 w-6 shrink-0 ${on ? 'text-(--color-icon-accent)' : 'text-(--color-text-warning)'}`} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="font-semibold">Notifications</span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-sm font-semibold ${
                on ? 'bg-(--color-success-muted) text-(--color-on-success-muted)' : 'bg-(--color-warning-muted) text-(--color-on-warning-muted)'
              }`}
            >
              <Icon name={on ? 'check' : 'close'} className="h-4 w-4" /> {on ? 'On' : 'Off'}
            </span>
          </p>
          <p className="mt-0.5 text-sm wrap-break-word text-(--color-text-secondary)">
            {on
              ? `${studentName} gets a notification when you send a boost, even when the app is closed.`
              : `${studentName} won't get a notification. They'll see your boost when they open the app.`}
          </p>
        </div>
      </div>
    </Card>
  );
}
