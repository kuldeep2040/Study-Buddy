// Student onboarding step 2: subjects + daily goal. A DSA-only student gets no subject editor:
// their topics are the DSA patterns (owner, 2026-12-20).
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { VStack } from '@astryxdesign/core/VStack';
import { updateSettings } from '../../api/settings.js';
import { getErrorMessage } from '../../api/client.js';
import { useSubjects } from '../../hooks/useSubjects.js';
import StepShell from './StepShell.jsx';
import SubjectChipsEditor from './SubjectChipsEditor.jsx';
import GoalPicker from './GoalPicker.jsx';
import FormMessage from '../ui/FormMessage.jsx';
import Spinner from '../ui/Spinner.jsx';

export default function StudyPlanStep({ settings, onBack, onDone }) {
  const subjectsState = useSubjects();
  const [goal, setGoal] = useState(settings.dailyGoalMinutes || 240);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleNext() {
    setSaving(true);
    setError('');
    try {
      onDone(await updateSettings({ dailyGoalMinutes: goal }));
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <StepShell step={2} title="Your study plan 📚" subtitle="You can change all of this later in Settings.">
      <VStack gap={6}>
        <section className="grid grid-cols-1 gap-3">
          <Heading level={2}>
            {subjectsState.topicsOnly ? 'Topics' : 'Subjects'}
          </Heading>
          {subjectsState.status === 'loading' ? (
            <Spinner className="h-5 w-5 text-(--color-icon-accent)" />
          ) : subjectsState.status === 'error' ? (
            <FormMessage text={subjectsState.error} />
          ) : subjectsState.topicsOnly ? (
            <p className="text-(--color-text-secondary)" data-testid="dsa-topics-note">
              Your topics come from the DSA list: {subjectsState.subjects.slice(0, 3).map((s) => s.name).join(', ')}
              {subjectsState.subjects.length > 3 && ` and ${subjectsState.subjects.length - 3} more`}. You pick one each time you start studying.
            </p>
          ) : (
            <SubjectChipsEditor subjectsState={subjectsState} />
          )}
        </section>
        <section className="grid grid-cols-1 gap-3 border-t border-(--color-border) pt-6">
          <div>
            <Heading level={2}>
              Daily goal
            </Heading>
            <p className="text-(--color-text-secondary)">How long do you want to study each day?</p>
          </div>
          <GoalPicker value={goal} onChange={setGoal} />
        </section>
        <VStack gap={3}>
          <FormMessage text={error} />
          <div className="flex gap-2">
            <Button size="lg" onClick={onBack} label="Back" />
            <Button variant="primary" size="lg" className="flex-1" isLoading={saving} onClick={handleNext} label="Next" />
          </div>
        </VStack>
      </VStack>
    </StepShell>
  );
}
