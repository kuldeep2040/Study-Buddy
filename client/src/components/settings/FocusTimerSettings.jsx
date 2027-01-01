// Settings → "Focus timer": Pomodoro lengths and the sound. "Save" sends only what changed.
// The lengths apply to the NEXT Pomodoro session (a running one keeps the lengths it started with).
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Switch } from '@astryxdesign/core/Switch';
import { VStack } from '@astryxdesign/core/VStack';
import { updateSettings } from '../../api/settings.js';
import { getFormErrors } from '../../api/client.js';
import { playChime, unlockSound } from '../../utils/alerts.js';
import FormMessage from '../ui/FormMessage.jsx';
import Icon from '../ui/Icon.jsx';

const FIELDS = [
  { key: 'focusMinutes', label: 'Focus', unit: 'min', min: 5, max: 90, step: 5 },
  { key: 'shortBreakMinutes', label: 'Short break', unit: 'min', min: 1, max: 30, step: 1 },
  { key: 'longBreakMinutes', label: 'Long break', unit: 'min', min: 5, max: 60, step: 5 },
  { key: 'roundsBeforeLongBreak', label: 'Long break after', unit: 'rounds', min: 2, max: 8, step: 1 },
];

function Stepper({ field, value, onChange }) {
  const set = (next) => onChange(Math.min(field.max, Math.max(field.min, next)));
  return (
    <div className="flex items-center gap-2 py-2">
      <span className="min-w-0 flex-1">{field.label}</span>
      <IconButton label={`${field.label}: less`} isDisabled={value <= field.min} onClick={() => set(value - field.step)} icon={<Icon name="minus" className="h-5 w-5" />} />
      <span className="w-19 text-center font-semibold tabular-nums" aria-live="polite">
        {value} {field.unit}
      </span>
      <IconButton label={`${field.label}: more`} isDisabled={value >= field.max} onClick={() => set(value + field.step)} icon={<Icon name="plus" className="h-5 w-5" />} />
    </div>
  );
}

export default function FocusTimerSettings({ settings, onSaved }) {
  const [pomodoro, setPomodoro] = useState(settings.pomodoro);
  const [soundEnabled, setSoundEnabled] = useState(settings.soundEnabled);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ tone: 'success', text: '' });

  const changes = {
    ...(JSON.stringify(pomodoro) !== JSON.stringify(settings.pomodoro) && { pomodoro }),
    ...(soundEnabled !== settings.soundEnabled && { soundEnabled }),
  };
  const dirty = Object.keys(changes).length > 0;

  function setField(key, value) {
    setPomodoro((current) => ({ ...current, [key]: value }));
    setMessage({ tone: 'success', text: '' });
  }

  async function handleSave() {
    setSaving(true);
    try {
      onSaved(await updateSettings(changes));
      setMessage({ tone: 'success', text: 'Saved (used from your next Pomodoro session)' });
    } catch (err) {
      setMessage({ tone: 'error', text: getFormErrors(err).formError });
    } finally {
      setSaving(false);
    }
  }

  return (
    <VStack gap={3}>
      <div className="divide-y divide-(--color-border) border-b border-(--color-border)">
        {FIELDS.map((field) => (
          <Stepper key={field.key} field={field} value={pomodoro[field.key]} onChange={(value) => setField(field.key, value)} />
        ))}
      </div>
      <div>
        <Switch label="Sound when a round or break ends" value={soundEnabled} onChange={setSoundEnabled} labelPosition="start" labelSpacing="spread" width="100%" />
        <Button
          size="sm"
          variant="ghost"
          className="-ml-3 text-(--color-text-accent)!"
          icon={<Icon name="play" className="h-4 w-4" />}
          label="Test sound"
          onClick={() => {
            unlockSound();
            playChime('alert');
          }}
        />
      </div>
      <FormMessage {...message} />
      <Button variant="primary" width="100%" isLoading={saving} isDisabled={!dirty} onClick={handleSave} label="Save" />
    </VStack>
  );
}
