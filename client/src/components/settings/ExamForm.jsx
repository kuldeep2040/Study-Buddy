// Name + date form for adding or editing one exam. `exam` = the exam being edited (or null to add).
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { getFormErrors } from '../../api/client.js';
import { todayIst } from '../../utils/format.js';
import ConfirmPopup from '../ui/ConfirmPopup.jsx';
import FormMessage from '../ui/FormMessage.jsx';
import ExamQuickPicks from '../syllabus/ExamQuickPicks.jsx';

const errorStatus = (message) => (message ? { type: 'error', message } : undefined);

export default function ExamForm({ exam = null, onSave, onCancel, onDelete }) {
  const [name, setName] = useState(exam?.name ?? '');
  const [date, setDate] = useState(exam?.date ?? '');
  const [deleting, setDeleting] = useState(false); // asking "Delete …?"
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const isPast = Boolean(exam && exam.daysLeft < 0);

  async function run(action) {
    setBusy(true);
    setError('');
    setFieldErrors({});
    try {
      await action();
    } catch (err) {
      const { formError, fieldErrors: byField } = getFormErrors(err);
      setFieldErrors(byField);
      setError(formError);
      setBusy(false); // on success the form closes, so only reset after an error
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const missing = {};
    if (!name.trim()) missing.name = 'Please enter the exam name';
    if (!date) missing.date = 'Please pick the exam date';
    if (Object.keys(missing).length) return setFieldErrors(missing);
    // Edit: send only what changed. Add: send both.
    const changes = exam ? Object.fromEntries(Object.entries({ name: name.trim(), date }).filter(([key, value]) => value !== exam[key])) : { name, date };
    if (exam && Object.keys(changes).length === 0) return onCancel();
    run(() => onSave(changes));
  }

  return (
    <form onSubmit={handleSubmit} className="py-3" noValidate data-testid="exam-form">
      <VStack gap={4}>
        <VStack gap={2}>
          <TextInput label="Exam name" htmlName="examName" maxLength={60} placeholder="e.g. JEE Main" value={name} onChange={setName} status={errorStatus(fieldErrors.name)} hasAutoFocus={!exam} />
          <ExamQuickPicks value={name} onPick={setName} disabled={busy} />
        </VStack>
        <TextInput
          label="Exam date"
          htmlName="examDate"
          type="date" // the phone's own date picker (Astryx's DateInput is 75 KB more to download)
          // A finished exam keeps its (past) date when renamed; a new or upcoming one can't move into the past.
          min={isPast ? undefined : todayIst()}
          value={date}
          onChange={setDate}
          status={errorStatus(fieldErrors.date)}
        />
        <FormMessage text={error} />
        <div className="flex gap-2">
          <Button type="submit" variant="primary" className="flex-1" isLoading={busy} label={exam ? 'Save' : 'Add exam'} />
          <Button onClick={onCancel} isDisabled={busy} label="Cancel" />
        </div>
        {exam && <Button variant="ghost" width="100%" className="text-(--color-text-error)!" onClick={() => setDeleting(true)} isDisabled={busy} label="Delete this exam" />}
      </VStack>
      {deleting && (
        <ConfirmPopup title={`Delete “${exam.name}”?`} text="It will be removed from your exams." onConfirm={onDelete} onClose={() => setDeleting(false)} />
      )}
    </form>
  );
}
