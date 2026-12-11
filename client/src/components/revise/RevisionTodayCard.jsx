// "Revise today": late revisions first, then today's; ticked ones stay (struck through) so a
// mistaken tap can be undone today. Empty → a calm "nothing due" with what's coming this week.
// readOnly + title are for the supporter's view of a student.
import Card from '../ui/Card.jsx';
import Alert from '../ui/Alert.jsx';
import RevisionRow from './RevisionRow.jsx';

function emptyText(today, readOnly) {
  const coming = today.upcomingThisWeek;
  const later = coming ? ` ${coming} coming up this week.` : '';
  if (today.doneToday.length) return readOnly ? `All of today's revisions are done! 🎉${later}` : `All done for today. Great work! 🎉${later}`;
  return `Nothing to revise today.${later}`;
}

export default function RevisionTodayCard({ today, readOnly = false, busyId = null, error = '', onDone, onUndo, title = 'Revise today' }) {
  const nothingDue = today.due.length === 0;
  return (
    <Card data-testid="revise-today">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        {!nothingDue && <span className="text-sm font-medium text-muted">{today.due.length} to go</span>}
      </div>
      <Alert tone="error" className="mt-2">
        {error}
      </Alert>
      {nothingDue && <p className="mt-2 text-sm text-muted">{emptyText(today, readOnly)}</p>}
      {(today.due.length > 0 || today.doneToday.length > 0) && (
        <ul className="mt-1 divide-y divide-line">
          {today.due.map((revision) => (
            <RevisionRow key={revision.id} revision={revision} readOnly={readOnly} busy={busyId === revision.id} onToggle={() => onDone?.(revision.id)} />
          ))}
          {today.doneToday.map((revision) => (
            <RevisionRow key={revision.id} revision={revision} done readOnly={readOnly} busy={busyId === revision.id} onToggle={() => onUndo?.(revision.id)} />
          ))}
        </ul>
      )}
    </Card>
  );
}
