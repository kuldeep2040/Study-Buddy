// Add or edit one mock test. `test` = the test being edited (null = a new one).
// Always: name, date, marks. Optional: which exam, marks per subject, mistakes, rank / percentile.
// The rules (and the smart defaults from the last test) live in utils/mockTestForm.js.
import { useState } from 'react';
import { getFormErrors } from '../../api/client.js';
import { todayIst } from '../../utils/format.js';
import { checkForm, initialFormState, liveTotal, mapServerErrors } from '../../utils/mockTestForm.js';
import { formatMarks, formatPercent } from '../../utils/mockTests.js';
import TextField from '../ui/TextField.jsx';
import Button from '../ui/Button.jsx';
import Alert from '../ui/Alert.jsx';
import SegmentedControl from '../ui/SegmentedControl.jsx';
import ChipPicker from './ChipPicker.jsx';
import SubjectMarksFields from './SubjectMarksFields.jsx';
import MoreDetailsFields from './MoreDetailsFields.jsx';

const MODES = [
  { value: 'total', label: 'Total marks' },
  { value: 'subjects', label: 'By subject' },
];

/** Exam chips: "No exam" + the student's exams (+ a deleted exam this test still points at). */
function examOptions(exams, test) {
  const options = [{ value: '', label: 'No exam' }, ...exams.map((exam) => ({ value: exam.id, label: exam.name }))];
  if (test?.examId && !exams.some((exam) => exam.id === test.examId)) options.push({ value: test.examId, label: test.examName ?? 'Old exam' });
  return options;
}

export default function MockTestForm({ test = null, tests, exams, subjects, onSave, onCancel, onDelete }) {
  const today = todayIst();
  const [form, setForm] = useState(() => initialFormState({ test, tests, exams, subjects, today }));
  const [showMore, setShowMore] = useState(() => Boolean(form.wrong || form.silly || form.notAttempted || form.rank || form.percentile));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const total = liveTotal(form);

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const setRow = (index, key, value) =>
    setForm((current) => ({ ...current, rows: current.rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)) }));

  async function run(action, rowIndexes = []) {
    setBusy(true);
    setFormError('');
    try {
      await action();
    } catch (err) {
      const { fieldErrors, formError: message } = getFormErrors(err);
      const mapped = mapServerErrors(fieldErrors, rowIndexes);
      setErrors(mapped);
      if (Object.keys(mapped).some((key) => ['wrong', 'silly', 'notAttempted', 'rank', 'percentile'].includes(key))) setShowMore(true);
      setFormError(message);
      setBusy(false); // on success the form closes, so only reset after an error
    }
  }

  function submit(event) {
    event.preventDefault();
    const { errors: problems, body, rowIndexes } = checkForm(form, today);
    setErrors(problems);
    if (Object.keys(problems).length > 0) {
      if (['wrong', 'silly', 'notAttempted', 'rank', 'percentile'].some((key) => problems[key])) setShowMore(true);
      return;
    }
    run(() => onSave(body), rowIndexes);
  }

  function remove() {
    if (!window.confirm(`Delete "${test.name}"? This can't be undone.`)) return;
    run(onDelete);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4" data-testid="mock-test-form">
      <TextField label="Test name" name="testName" maxLength={60} placeholder="e.g. JEE Main Mock 4" value={form.name} error={errors.name} onChange={(e) => set('name', e.target.value)} autoFocus={!test} />
      <TextField label="Date" name="testDate" type="date" max={today} value={form.date} error={errors.date} onChange={(e) => set('date', e.target.value)} />

      {(exams.length > 0 || test?.examId) && (
        <div>
          <p className="mb-1.5 text-sm font-medium text-ink-soft">For which exam?</p>
          <ChipPicker label="Exam" options={examOptions(exams, test)} value={form.examId} onChange={(value) => set('examId', value)} disabled={busy} />
          {errors.examId && <p className="mt-1.5 text-sm text-danger">{errors.examId}</p>}
        </div>
      )}

      <div className="space-y-3">
        <SegmentedControl label="How to enter marks" options={MODES} value={form.mode} onChange={(value) => set('mode', value)} size="sm" />
        {form.mode === 'total' ? (
          <div className="grid grid-cols-2 gap-2">
            <TextField label="Your marks" name="score" type="number" step="any" value={form.score} error={errors.score} onChange={(e) => set('score', e.target.value)} />
            <TextField label="Out of" name="maxScore" type="number" step="any" min={0} value={form.maxScore} error={errors.maxScore} onChange={(e) => set('maxScore', e.target.value)} />
          </div>
        ) : (
          <SubjectMarksFields rows={form.rows} errors={errors} onChange={setRow} disabled={busy} />
        )}
        <p className="text-sm font-semibold text-ink" data-testid="live-total" aria-live="polite">
          {total ? `Total ${formatMarks(total.score)} / ${formatMarks(total.maxScore)} · ${formatPercent(total.percent)}` : ' '}
        </p>
        {form.mode === 'total' && <p className="-mt-2 text-sm text-muted">Negative marking? A total below 0 is fine.</p>}
      </div>

      <div className="rounded-2xl bg-surface-2 p-3">
        <button type="button" aria-expanded={showMore} onClick={() => setShowMore((open) => !open)} className="flex min-h-11 w-full items-center justify-between text-left text-sm font-semibold text-accent">
          <span>More details (optional)</span>
          <span aria-hidden="true">{showMore ? '−' : '+'}</span>
        </button>
        {!showMore && <p className="text-sm text-muted">Mistakes, rank, percentile</p>}
        {showMore && (
          <div className="mt-2">
            <MoreDetailsFields form={form} errors={errors} onChange={set} disabled={busy} />
          </div>
        )}
      </div>

      <Alert tone="error">{formError}</Alert>
      <div className="flex gap-2">
        <Button type="submit" className="flex-1" loading={busy}>
          {test ? 'Save' : 'Add test'}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
      {test && (
        <Button type="button" variant="ghost" className="w-full text-danger" onClick={remove} disabled={busy}>
          Delete this test
        </Button>
      )}
    </form>
  );
}
