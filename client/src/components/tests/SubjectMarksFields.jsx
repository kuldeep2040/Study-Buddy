// "By subject" marks: one row per subject (colour dot · marks / out of). Empty rows are skipped;
// the total underneath is the sum of the filled ones (the server adds them up the same way).
import { subjectColor } from '../../utils/subjectColors.js';

function MarkBox({ label, value, onChange, error, disabled }) {
  return (
    <input
      type="number"
      step="any"
      aria-label={label}
      aria-invalid={Boolean(error)}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      className={`min-h-11 w-20 rounded-xl border bg-surface px-2 text-center text-base text-ink tabular-nums shadow-sm focus:ring-2 focus:outline-none ${
        error ? 'border-danger focus:ring-danger-line' : 'border-line focus:border-accent focus:ring-brand-line'
      }`}
    />
  );
}

export default function SubjectMarksFields({ rows, errors, onChange, disabled }) {
  return (
    <div data-testid="subject-marks">
      <div className="mb-1 flex items-center gap-2 pr-1 text-xs font-semibold tracking-wider text-muted uppercase">
        <span className="flex-1">Subject</span>
        <span className="w-20 text-center">Marks</span>
        <span className="w-3" />
        <span className="w-20 text-center">Out of</span>
      </div>
      <ul className="space-y-2">
        {rows.map((row, index) => {
          const scoreError = errors[`rows.${index}.score`];
          const maxError = errors[`rows.${index}.maxScore`];
          return (
            <li key={row.subject} data-subject={row.subject}>
              <div className="flex items-center gap-2">
                <span className="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold text-ink">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: subjectColor(row.subject) }} aria-hidden="true" />
                  <span className="truncate">{row.subject}</span>
                </span>
                <MarkBox label={`${row.subject} marks`} value={row.score} error={scoreError} disabled={disabled} onChange={(value) => onChange(index, 'score', value)} />
                <span className="w-3 text-center text-muted">/</span>
                <MarkBox label={`${row.subject} maximum marks`} value={row.maxScore} error={maxError} disabled={disabled} onChange={(value) => onChange(index, 'maxScore', value)} />
              </div>
              {(scoreError || maxError) && <p className="mt-1 text-right text-sm text-danger">{scoreError || maxError}</p>}
            </li>
          );
        })}
      </ul>
      {errors.subjects && <p className="mt-2 text-sm text-danger">{errors.subjects}</p>}
      <p className="mt-2 text-sm text-muted">Leave a subject empty if it wasn&apos;t in this test. The total is added up for you.</p>
    </div>
  );
}
