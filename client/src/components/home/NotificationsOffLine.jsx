// Home: "Notifications are off on this device" with a way to turn them on, so a student doesn't miss
// boosts without knowing it. Hidden when they're on, or when this browser can't do them at all.
// ✕ hides it for a week on THIS device.
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { IconButton } from '@astryxdesign/core/IconButton';
import { useNavigate } from 'react-router-dom';
import { usePushNotifications } from '../../hooks/usePushNotifications.js';
import FormMessage from '../ui/FormMessage.jsx';
import Icon from '../ui/Icon.jsx';

const KEY = 'studybuddy:pushLineHiddenUntil';
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const TEXT = {
  off: 'You could miss boosts and break alerts when the app is closed.',
  denied: 'They are blocked in your browser or phone settings.',
  install: 'On iPhone and iPad, add the app to your Home Screen first.',
};

function isHidden() {
  try {
    return Number(localStorage.getItem(KEY)) > Date.now();
  } catch {
    return false; // storage blocked → just show it
  }
}

export default function NotificationsOffLine() {
  const { status, busy, message, turnOn } = usePushNotifications();
  const [hidden, setHidden] = useState(isHidden);
  const navigate = useNavigate();
  if (hidden || !TEXT[status]) return null;

  function hide() {
    try {
      localStorage.setItem(KEY, String(Date.now() + WEEK_MS));
    } catch {
      /* ignore */
    }
    setHidden(true);
  }

  return (
    <Card data-testid="push-off-line">
      <div className="flex items-start gap-3">
        <Icon name="bellOff" className="mt-0.5 h-6 w-6 shrink-0 text-(--color-text-warning)" />
        <div className="grid min-w-0 flex-1 gap-3">
          <div>
            <p className="font-semibold">Notifications are off on this device</p>
            <p className="text-sm text-(--color-text-secondary)">{TEXT[status]}</p>
          </div>
          <FormMessage {...message} />
          {status === 'off' ? (
            <Button className="justify-self-start" onClick={turnOn} isLoading={busy} label="Turn on" />
          ) : (
            <Button className="justify-self-start" onClick={() => navigate('/settings', { state: { open: 'notifications' } })} label="Show me how" />
          )}
        </div>
        <IconButton variant="ghost" className="-mt-2 -mr-2" onClick={hide} label="Hide for a week" icon={<Icon name="close" className="h-5 w-5" />} />
      </div>
    </Card>
  );
}
