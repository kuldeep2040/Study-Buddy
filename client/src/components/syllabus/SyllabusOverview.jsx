// The top card: overall progress ("18 of 54 chapters done", or questions for DSA) + how many are in each status.
import { CHAPTER_STATUSES, percentDone } from '../../utils/syllabus.js';
import Card from '../ui/Card.jsx';
import SyllabusBar from './SyllabusBar.jsx';

const COUNT_FIELD = { 'not-done': 'notDone', 'in-progress': 'inProgress', done: 'done', 'needs-revision': 'needsRevision' };

export default function SyllabusOverview({ totals, title = 'Your progress', items = 'chapters' }) {
  const percent = percentDone(totals);
  return (
    <Card className="space-y-3" data-testid="syllabus-overview">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          <p className="text-sm text-muted">
            {totals.done} of {totals.total} {items} done{percent === 100 ? ' 🎉' : ''}
            {totals.hidden > 0 && ` · ${totals.hidden} hidden`}
          </p>
        </div>
        <p className="text-3xl font-bold text-ink tabular-nums">{percent}%</p>
      </div>
      <SyllabusBar counts={totals} className="h-3" />
      <ul className="grid grid-cols-2 gap-2 text-sm">
        {CHAPTER_STATUSES.map((status) => (
          <li key={status.value} className="flex items-center gap-1.5 text-ink-soft">
            {status.emoji && <span aria-hidden="true">{status.emoji}</span>}
            {status.label}
            <span className="ml-auto font-semibold text-ink tabular-nums">{totals[COUNT_FIELD[status.value]]}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
