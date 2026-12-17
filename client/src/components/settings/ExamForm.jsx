// Name + date form for adding or editing one exam. `exam` = the exam being edited (or null to add).
import { useState } from 'react';
import { getFormErrors } from '../../api/client.js';
import { todayIst } from '../../utils/format.js';
import TextField from '../ui/TextField.jsx';
import Button from '../ui/Button.jsx';
import Alert from '../ui/Alert.jsx';
import ExamQuickPicks from '../syllabus/ExamQuickPicks.jsx';

export default function ExamForm({ exam = null, onSave, onCancel, onDelete }) {
  const [name, setName] = useState(exam?.name ?? '');
  const [date, setDate] = useState(exam?.date ?? '');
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

  function handleDelete() {
    if (!window.confirm(`Delete "${exam.name}" from your exams?`)) return;
    run(onDelete);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-2xl bg-surface-2 p-3" noValidate data-testid="exam-form">
      <TextField label="Exam name" name="examName" maxLength={60} placeholder="e.g. JEE Main" value={name} onChange={(e) => setName(e.target.value)} error={fieldErrors.name} autoFocus={!exam} />
      <ExamQuickPicks value={name} onPick={setName} disabled={busy} />
      <TextField
        label="Exam date"
        name="examDate"
        type="date"
        // A finished exam keeps its (past) date when renamed; a new or upcoming one can't move into the past.
        min={isPast ? undefined : todayIst()}
        value={date}
        onChange={(e) => setDate(e.target.value)}
        error={fieldErrors.date}
      />
      <Alert tone="error">{error}</Alert>
      <div className="flex gap-2">
        <Button type="submit" className="flex-1" loading={busy}>
          {exam ? 'Save' : 'Add exam'}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
      {exam && (
        <Button type="button" variant="ghost" className="w-full text-danger" onClick={handleDelete} disabled={busy}>
          Delete this exam
        </Button>
      )}
    </form>
  );
}
