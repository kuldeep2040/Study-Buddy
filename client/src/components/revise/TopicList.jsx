// "Your topics", grouped by subject: topics still in progress first (soonest / latest due first),
// mastered ones last. readOnly for the supporter's view.
import { subjectColor } from '../../utils/subjectColors.js';
import Card from '../ui/Card.jsx';
import TopicRow from './TopicRow.jsx';

/** In progress before mastered; among those in progress, the earliest due date first. */
function byNextDue(a, b) {
  if (Boolean(a.masteredOn) !== Boolean(b.masteredOn)) return a.masteredOn ? 1 : -1;
  return (a.next?.dueDate ?? '').localeCompare(b.next?.dueDate ?? '') || a.name.localeCompare(b.name);
}

export default function TopicList({ topics, readOnly = false, onRename, onDelete, emptyText, title = 'Your topics' }) {
  const groups = new Map();
  for (const topic of topics) groups.set(topic.subject, [...(groups.get(topic.subject) ?? []), topic]);
  const subjects = [...groups.keys()].sort((a, b) => a.localeCompare(b));
  const mastered = topics.filter((t) => t.masteredOn).length;

  return (
    <Card data-testid="topic-list">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        {topics.length > 0 && (
          <span className="text-sm font-medium text-muted">
            {topics.length} · {mastered} mastered
          </span>
        )}
      </div>
      {topics.length === 0 && <p className="mt-2 text-sm text-muted">{emptyText}</p>}
      {subjects.map((subject) => (
        <section key={subject} className="mt-3" aria-label={subject}>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-ink-soft">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: subjectColor(subject) }} aria-hidden="true" />
            {subject}
          </h3>
          <ul className="divide-y divide-line">
            {groups.get(subject).sort(byNextDue).map((topic) => (
              <TopicRow key={topic.id} topic={topic} readOnly={readOnly} onRename={onRename} onDelete={onDelete} />
            ))}
          </ul>
        </section>
      ))}
    </Card>
  );
}
