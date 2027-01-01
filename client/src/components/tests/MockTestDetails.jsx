// What a test shows when tapped: marks per subject (with bars), the mistake analysis compared with
// the test before it ("was 5 last test 👏"), and rank / percentile. Shared by student and supporter.
import { subjectColor } from '../../utils/subjectColors.js';
import { formatMarks, formatPercent, mistakeLines, rankLine } from '../../utils/mockTests.js';

export default function MockTestDetails({ test, previous }) {
  const mistakes = mistakeLines(test, previous);
  const ranks = rankLine(test);
  const nothingMore = test.subjects.length === 0 && mistakes.length === 0 && !ranks;

  return (
    <div className="grid gap-4 text-sm" data-testid="test-details">
      {test.subjects.length > 0 && (
        <ul className="grid gap-3">
          {test.subjects.map((item) => (
            <li key={item.subject} className="grid gap-1.5">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: subjectColor(item.subject) }} aria-hidden="true" />
                <span className="min-w-0 flex-1 font-semibold wrap-break-word">{item.subject}</span>
                <span className="text-(--color-text-secondary) tabular-nums">
                  {formatMarks(item.score)}/{formatMarks(item.maxScore)} · <b className="font-semibold text-(--color-text-primary)">{formatPercent(item.percent)}</b>
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-(--color-track)" aria-hidden="true">
                <div className="h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, item.percent))}%`, backgroundColor: subjectColor(item.subject) }} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {mistakes.length > 0 && (
        <ul className="grid gap-1" data-testid="mistake-lines">
          {mistakes.map((line) => (
            <li key={line.key}>
              {line.label}: <b className="font-semibold">{line.value}</b>
              {line.was !== null && (
                <span className={line.better ? 'text-(--color-text-success)' : 'text-(--color-text-secondary)'}>
                  {' '}
                  (was {line.was} last test){line.better ? ' 👏' : ''}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {ranks && <p className="font-semibold">{ranks}</p>}
      {nothingMore && <p className="text-(--color-text-secondary)">No subject marks or extra details for this test.</p>}
    </div>
  );
}
