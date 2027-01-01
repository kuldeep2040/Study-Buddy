// "By subject" marks: one row per subject (colour dot · marks / out of). Empty rows are skipped;
// the total underneath is the sum of the filled ones (the server adds them up the same way).
import { useId } from 'react';
import { subjectColor } from '../../utils/subjectColors.js';
import NumberBox from './NumberBox.jsx';

const COLUMN = 'w-21 shrink-0 max-[359px]:w-16'; // 84 px, less on very narrow phones
const errorText = 'text-sm text-(--color-text-error)';

export default function SubjectMarksFields({ rows, errors, onChange, disabled }) {
  const id = useId();
  // These boxes are too narrow for an error icon or message: they only turn red, and the message goes under the row.
  const box = { isLabelHidden: true, isDisabled: disabled, width: '100%', statusVariant: 'tooltip', controlClassName: '[&_button]:hidden' };
  return (
    <div className="grid gap-2" data-testid="subject-marks">
      <div className="flex items-center gap-2 text-sm text-(--color-text-secondary) max-[359px]:gap-1" aria-hidden="true">
        <span className="flex-1">Subject</span>
        <span className={COLUMN}>Marks</span>
        <span className="w-2 shrink-0" />
        <span className={COLUMN}>Out of</span>
      </div>
      <ul className="grid gap-2">
        {rows.map((row, index) => {
          const scoreError = errors[`rows.${index}.score`];
          const maxError = errors[`rows.${index}.maxScore`];
          const describedBy = scoreError || maxError ? `${id}-${index}` : undefined;
          return (
            <li key={row.subject} data-subject={row.subject}>
              <div className="flex items-center gap-2 max-[359px]:gap-1 max-[359px]:text-sm">
                <span className="flex min-w-0 flex-1 items-center gap-2 font-medium max-[359px]:gap-1.5">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: subjectColor(row.subject) }} aria-hidden="true" />
                  <span className="min-w-0 wrap-anywhere hyphens-auto">{row.subject}</span>
                </span>
                <span className={COLUMN}>
                  <NumberBox {...box} aria-describedby={describedBy} label={`${row.subject} marks`} value={row.score} error={scoreError} onChange={(value) => onChange(index, 'score', value)} />
                </span>
                <span className="w-2 shrink-0 text-center text-(--color-text-secondary)">/</span>
                <span className={COLUMN}>
                  <NumberBox {...box} aria-describedby={describedBy} label={`${row.subject} maximum marks`} value={row.maxScore} error={maxError} onChange={(value) => onChange(index, 'maxScore', value)} />
                </span>
              </div>
              {(scoreError || maxError) && <p id={describedBy} className={`mt-1 text-right ${errorText}`}>{scoreError || maxError}</p>}
            </li>
          );
        })}
      </ul>
      {errors.subjects && (
        <p className={errorText} role="alert">
          {errors.subjects}
        </p>
      )}
      <p className="text-sm text-(--color-text-secondary)">Leave a subject empty if it wasn&apos;t in this test. The total is added up for you.</p>
    </div>
  );
}
