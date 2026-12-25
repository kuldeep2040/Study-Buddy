// "Your topics": one card per subject (tap to open / close), like the Syllabus tab. The closed card
// says how many topics it has and what's next. Inside: topics in progress first (soonest / latest due
// first), mastered ones last. readOnly for the supporter's view.
import { friendlyDay } from '../../utils/format.js';
import { subjectColor } from '../../utils/subjectColors.js';
import Card from '../ui/Card.jsx';
import CollapsibleCard from '../ui/CollapsibleCard.jsx';
import TopicRow from './TopicRow.jsx';

const OPEN_UP_TO = 5; // a short list starts open; a longer one starts closed, so the page stays calm

/** In progress before mastered; among those in progress, the earliest due date first. */
function byNextDue(a, b) {
  if (Boolean(a.masteredOn) !== Boolean(b.masteredOn)) return a.masteredOn ? 1 : -1;
  return (a.next?.dueDate ?? '').localeCompare(b.next?.dueDate ?? '') || a.name.localeCompare(b.name);
}

/** "3 topics · 1 late" / "3 topics · next tomorrow" / "2 topics · all mastered" (`topics` sorted by byNextDue). */
function summaryText(topics) {
  const count = topics.length === 1 ? '1 topic' : `${topics.length} topics`;
  const late = topics.filter((t) => t.next?.daysLate).length;
  if (late) return `${count} · ${late} late`;
  const { next } = topics[0];
  return `${count} · ${next ? `next ${friendlyDay(next.dueDate)}` : 'all mastered'}`;
}

export default function TopicList({ topics, readOnly = false, onRename, onDelete, emptyText, title = 'Your topics' }) {
  const groups = new Map();
  for (const topic of topics) groups.set(topic.subject, [...(groups.get(topic.subject) ?? []), topic]);
  const subjects = [...groups.keys()].sort((a, b) => a.localeCompare(b));
  const mastered = topics.filter((t) => t.masteredOn).length;
  const startOpen = subjects.length === 1 || topics.length <= OPEN_UP_TO;

  return (
    <section className="space-y-3" data-testid="topic-list">
      <div className="flex items-baseline justify-between gap-2 px-1">
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        {topics.length > 0 && (
          <span className="text-sm font-medium text-muted">
            {topics.length} · {mastered} mastered
          </span>
        )}
      </div>
      {topics.length === 0 && <Card className="text-sm text-muted">{emptyText}</Card>}
      {subjects.map((subject) => {
        const sorted = groups.get(subject).sort(byNextDue);
        return (
          <CollapsibleCard
            key={subject}
            defaultOpen={startOpen}
            data-testid="topic-subject"
            data-subject={subject}
            title={
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: subjectColor(subject) }} aria-hidden="true" />
                <span className="min-w-0">{subject}</span>
              </span>
            }
            summary={summaryText(sorted)}
          >
            <ul className="divide-y divide-line">
              {sorted.map((topic) => (
                <TopicRow key={topic.id} topic={topic} readOnly={readOnly} onRename={onRename} onDelete={onDelete} />
              ))}
            </ul>
          </CollapsibleCard>
        );
      })}
    </section>
  );
}
