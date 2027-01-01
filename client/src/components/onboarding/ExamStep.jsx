// Student onboarding step 1: which exam, and when?
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { updateSettings } from '../../api/settings.js';
import { getFormErrors } from '../../api/client.js';
import { daysUntil, todayIst } from '../../utils/format.js';
import StepShell from './StepShell.jsx';
import FormMessage from '../ui/FormMessage.jsx';
import Icon from '../ui/Icon.jsx';
import ExamQuickPicks from '../syllabus/ExamQuickPicks.jsx';

const errorStatus = (message) => (message ? { type: 'error', message } : undefined);

export default function ExamStep({ settings, onDone }) {
  const [examName, setExamName] = useState(settings.examName || '');
  const [examDate, setExamDate] = useState(settings.examDate || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const daysLeft = examDate ? daysUntil(examDate) : null;

  async function handleSubmit(event) {
    event.preventDefault();
    const missing = {};
    if (!examName.trim()) missing.examName = 'Please enter the exam name';
    if (!examDate) missing.examDate = 'Please pick the exam date';
    if (Object.keys(missing).length) return setFieldErrors(missing);

    setSaving(true);
    setError('');
    setFieldErrors({});
    try {
      onDone(await updateSettings({ examName, examDate }));
    } catch (err) {
      const { formError, fieldErrors: byField } = getFormErrors(err);
      setError(formError);
      setFieldErrors(byField);
      setSaving(false);
    }
  }

  return (
    <StepShell step={1} title="What are you preparing for? 🎯" subtitle="We'll count down the days with you.">
      <form onSubmit={handleSubmit} noValidate>
        <VStack gap={4}>
          <FormMessage text={error} />
          <VStack gap={2}>
            <TextInput
              label="Exam name"
              htmlName="examName"
              placeholder="e.g. JEE Main, NEET, Boards"
              value={examName}
              onChange={setExamName}
              status={errorStatus(fieldErrors.examName)}
              maxLength={60}
            />
            <ExamQuickPicks value={examName} onPick={setExamName} disabled={saving} />
          </VStack>
          <TextInput
            label="Exam date"
            htmlName="examDate"
            type="date" // the phone's own date picker
            min={todayIst()}
            value={examDate}
            onChange={setExamDate}
            status={errorStatus(fieldErrors.examDate)}
          />
          {daysLeft !== null && daysLeft >= 0 && (
            <p className="rounded-(--radius-element) bg-(--color-accent-muted) px-4 py-3 text-center text-balance">
              <Icon name="calendar" className="mr-1.5 inline h-5 w-5 align-[-0.2em] text-(--color-icon-accent)" />
              <strong className="font-semibold">{daysLeft}</strong> {daysLeft === 1 ? 'day' : 'days'} to go. Let&apos;s make them count!
            </p>
          )}
          <Button type="submit" variant="primary" size="lg" width="100%" isLoading={saving} label="Next" />
        </VStack>
      </form>
    </StepShell>
  );
}
