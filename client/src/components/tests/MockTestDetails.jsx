// What a test shows when tapped: marks per subject (with bars), the mistake analysis compared with
// the test before it ("was 5 last test 👏"), and rank / percentile. Shared by student and supporter.
import { subjectColor } from '../../utils/subjectColors.js';
import { formatMarks, formatPercent, mistakeLines, rankLine } from '../../utils/mockTests.js';

export default function MockTestDetails({ test, previous }) {
  const mistakes = mistakeLines(test, previous);
  const ranks = rankLine(test);
  const nothingMore = test.subjects.length === 0 && mistakes.length === 0 && !ranks;

  return (
    <div className="space-y-3 text-sm" data-testid="test-details">
      {test.subjects.length > 0 && (
        <ul className="space-y-2">
          {test.subjects.map((item) => (
            <li key={item.subject}>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: subjectColor(item.subject) }} aria-hidden="true" />
                <span className="flex-1 font-semibold text-ink">{item.subject}</span>
                <span className="text-ink-soft tabular-nums">
                  {formatMarks(item.score)}/{formatMarks(item.maxScore)} · <b className="text-ink">{formatPercent(item.percent)}</b>
                </span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-surface" aria-hidden="true">
                <div className="h-1.5 rounded-full" style={{ width: `${Math.max(0, Math.min(100, item.percent))}%`, backgroundColor: subjectColor(item.subject) }} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {mistakes.length > 0 && (
        <ul className="space-y-1 text-ink-soft" data-testid="mistake-lines">
          {mistakes.map((line) => (
            <li key={line.key}>
              {line.label}: <b className="text-ink">{line.value}</b>
              {line.was !== null && (
                <span className={line.better ? 'text-success' : 'text-muted'}>
                  {' '}
                  (was {line.was} last test){line.better ? ' 👏' : ''}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {ranks && <p className="font-semibold text-ink">{ranks}</p>}
      {nothingMore && <p className="text-muted">No subject marks or extra details for this test.</p>}
    </div>
  );
}
