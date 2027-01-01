// Add or edit one mock test. `test` = the test being edited (null = a new one).
// Always: name, date, marks. Optional: which exam, marks per subject, mistakes, rank / percentile.
// The rules (and the smart defaults from the last test) live in utils/mockTestForm.js.
import { useId, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { getFormErrors } from '../../api/client.js';
import { todayIst } from '../../utils/format.js';
import { checkForm, initialFormState, liveTotal, mapServerErrors } from '../../utils/mockTestForm.js';
import { formatMarks, formatPercent } from '../../utils/mockTests.js';
import ConfirmPopup from '../ui/ConfirmPopup.jsx';
import Icon from '../ui/Icon.jsx';
import ChipPicker from './ChipPicker.jsx';
import NumberBox from './NumberBox.jsx';
import SubjectMarksFields from './SubjectMarksFields.jsx';
import MoreDetailsFields from './MoreDetailsFields.jsx';

const MODES = [
  { value: 'total', label: 'Total marks' },
  { value: 'subjects', label: 'By subject' },
];

const errorStatus = (message) => (message ? { type: 'error', message } : undefined);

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
  const [deleting, setDeleting] = useState(false); // asking "Delete …?"
  const [busy, setBusy] = useState(false);
  const total = liveTotal(form);
  const moreId = useId();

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

  return (
    <form onSubmit={submit} noValidate data-testid="mock-test-form">
      <VStack gap={4}>
        <TextInput label="Test name" htmlName="testName" maxLength={60} placeholder="e.g. JEE Main Mock 4" value={form.name} status={errorStatus(errors.name)} onChange={(value) => set('name', value)} hasAutoFocus={!test} />
        {/* type="date" = the phone's (or browser's) own date picker. Astryx's DateInput brings its own calendar too: 75 KB more to download. */}
        <TextInput label="Date" type="date" htmlName="testDate" max={today} value={form.date} status={errorStatus(errors.date)} onChange={(value) => set('date', value)} />

        {(exams.length > 0 || test?.examId) && (
          <VStack gap={2}>
            <Text type="label">For which exam?</Text>
            <ChipPicker label="Exam" options={examOptions(exams, test)} value={form.examId} onChange={(value) => set('examId', value)} disabled={busy} />
            {errors.examId && <p className="text-sm text-(--color-text-error)">{errors.examId}</p>}
          </VStack>
        )}

        <VStack gap={3}>
          <SegmentedControl label="How to enter marks" layout="fill" value={form.mode} onChange={(value) => set('mode', value)}>
            {MODES.map((option) => (
              <SegmentedControlItem key={option.value} value={option.value} label={option.label} />
            ))}
          </SegmentedControl>
          {form.mode === 'total' ? (
            <div className="grid grid-cols-2 items-start gap-2">
              <NumberBox label="Your marks" htmlName="score" value={form.score} error={errors.score} onChange={(value) => set('score', value)} />
              <NumberBox label="Out of" htmlName="maxScore" min={0} value={form.maxScore} error={errors.maxScore} onChange={(value) => set('maxScore', value)} />
            </div>
          ) : (
            <SubjectMarksFields rows={form.rows} errors={errors} onChange={setRow} disabled={busy} />
          )}
          <div>
            <p className="font-semibold" data-testid="live-total" aria-live="polite">
              {total ? `Total ${formatMarks(total.score)} / ${formatMarks(total.maxScore)} · ${formatPercent(total.percent)}` : '\u00a0'}
            </p>
            {form.mode === 'total' && <p className="text-sm text-(--color-text-secondary)">Negative marking? A total below 0 is fine.</p>}
          </div>
        </VStack>

        <div className="border-y border-(--color-border)">
          <button
            type="button"
            aria-expanded={showMore}
            aria-controls={moreId}
            onClick={() => setShowMore((open) => !open)}
            className="flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-(--radius-element) py-2 text-left focus-visible:-outline-offset-2"
          >
            <span className="grid min-w-0 flex-1">
              <span className="font-semibold">More details (optional)</span>
              {!showMore && <span className="text-sm text-(--color-text-secondary)">Mistakes, rank, percentile</span>}
            </span>
            <Icon name="chevron" className={`h-5 w-5 shrink-0 text-(--color-icon-secondary) ${showMore ? '-rotate-90' : 'rotate-90'}`} />
          </button>
          <div id={moreId} hidden={!showMore} className="pt-1 pb-4">
            {showMore && <MoreDetailsFields form={form} errors={errors} onChange={set} disabled={busy} />}
          </div>
        </div>

        {formError && <Banner role="alert" status="error" title={formError} />}
        <div className="flex gap-2">
          <Button type="submit" variant="primary" className="flex-1" isLoading={busy} label={test ? 'Save' : 'Add test'} />
          <Button onClick={onCancel} isDisabled={busy} label="Cancel" />
        </div>
        {test && <Button variant="ghost" width="100%" className="text-(--color-text-error)!" onClick={() => setDeleting(true)} isDisabled={busy} label="Delete this test" />}
      </VStack>
      {deleting && <ConfirmPopup title={`Delete “${test.name}”?`} text="This can't be undone." onConfirm={onDelete} onClose={() => setDeleting(false)} />}
    </form>
  );
}
