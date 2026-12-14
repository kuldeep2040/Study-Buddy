// Settings → "Exams & daily goal": the daily goal part (the exams are in ExamList).
import { useState } from 'react';
import { updateSettings } from '../../api/settings.js';
import { getErrorMessage } from '../../api/client.js';
import Button from '../ui/Button.jsx';
import Alert from '../ui/Alert.jsx';
import GoalPicker from '../onboarding/GoalPicker.jsx';

export default function DailyGoalSettings({ settings, onSaved }) {
  const [goal, setGoal] = useState(settings.dailyGoalMinutes);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ tone: 'success', text: '' });

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    try {
      onSaved(await updateSettings({ dailyGoalMinutes: goal }));
      setMessage({ tone: 'success', text: 'Saved ✓' });
    } catch (err) {
      setMessage({ tone: 'error', text: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-4" noValidate>
      <div>
        <p className="mb-2 text-sm font-medium text-ink-soft">Daily goal</p>
        <GoalPicker
          value={goal}
          onChange={(minutes) => {
            setGoal(minutes);
            setMessage({ tone: 'success', text: '' });
          }}
        />
      </div>
      <Alert tone={message.tone}>{message.text}</Alert>
      <Button type="submit" className="w-full" loading={saving} disabled={goal === settings.dailyGoalMinutes}>
        Save goal
      </Button>
    </form>
  );
}
