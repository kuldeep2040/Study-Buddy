// Settings → "Exams & daily goal": the daily goal part (the exams are in ExamList).
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { updateSettings } from '../../api/settings.js';
import { getErrorMessage } from '../../api/client.js';
import FormMessage from '../ui/FormMessage.jsx';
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
      setMessage({ tone: 'success', text: 'Saved' });
    } catch (err) {
      setMessage({ tone: 'error', text: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} noValidate>
      <VStack gap={4}>
        <Text type="label">Daily goal</Text>
        <GoalPicker
          value={goal}
          onChange={(minutes) => {
            setGoal(minutes);
            setMessage({ tone: 'success', text: '' });
          }}
        />
        <FormMessage {...message} />
        <Button type="submit" variant="primary" width="100%" isLoading={saving} isDisabled={goal === settings.dailyGoalMinutes} label="Save goal" />
      </VStack>
    </form>
  );
}
