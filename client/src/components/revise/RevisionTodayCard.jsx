// The main tile. "Revise today": sorted by subject, then topic name (owner, 2026-12-25; late ones carry a badge).
// Ticked ones stay at the end (struck through) so a mistaken tap can be undone today. Empty → a calm "nothing due" with what's coming this week.
// readOnly + title are for the supporter's view of a student.
import { Banner } from '@astryxdesign/core/Banner';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import RevisionRow from './RevisionRow.jsx';

/** By subject, then topic name ("Array 2" before "Array 10"). A copy: the loaded data isn't changed. */
function bySubjectAndName(revisions) {
  const compare = (a, b) => a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });
  return [...revisions].sort((a, b) => compare(a.subject, b.subject) || compare(a.name, b.name));
}

function emptyText(today, readOnly) {
  const coming = today.upcomingThisWeek;
  const later = coming ? ` ${coming} coming up this week.` : '';
  if (today.doneToday.length) return readOnly ? `All of today's revisions are done! 🎉${later}` : `All done for today. Great work! 🎉${later}`;
  return `Nothing to revise today.${later}`;
}

export default function RevisionTodayCard({ today, readOnly = false, busyId = null, error = '', onDone, onUndo, title = 'Revise today' }) {
  const nothingDue = today.due.length === 0;
  return (
    <Card className="main-tile" data-testid="revise-today">
      <VStack gap={2}>
        <div className="flex items-end justify-between gap-3">
          <Heading level={2}>{title}</Heading>
          {!nothingDue && (
            <p className="flex items-baseline gap-1.5 whitespace-nowrap" data-testid="revise-count">
              <Text type="display-2">{today.due.length}</Text>
              <Text color="secondary">to go</Text>
            </p>
          )}
        </div>
        {error && <Banner role="alert" status="error" title={error} />}
        {nothingDue && (
          <Text as="p" display="block" textWrap="pretty">
            {emptyText(today, readOnly)}
          </Text>
        )}
        {(today.due.length > 0 || today.doneToday.length > 0) && (
          <ul className="divide-y divide-(--color-text-primary)/15 border-t border-(--color-text-primary)/15">
            {bySubjectAndName(today.due).map((revision) => (
              <RevisionRow key={revision.id} revision={revision} readOnly={readOnly} busy={busyId === revision.id} onToggle={() => onDone?.(revision.id)} />
            ))}
            {bySubjectAndName(today.doneToday).map((revision) => (
              <RevisionRow key={revision.id} revision={revision} done readOnly={readOnly} busy={busyId === revision.id} onToggle={() => onUndo?.(revision.id)} />
            ))}
          </ul>
        )}
      </VStack>
    </Card>
  );
}
