// "Your topics": one card per subject (tap to open / close), like the Syllabus tab. The closed card
// says how many topics it has and what's next. Inside: topics in progress first (soonest / latest due
// first), mastered ones last. readOnly for the supporter's view.
import { useId, useState } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { friendlyDay } from '../../utils/format.js';
import { subjectColor } from '../../utils/subjectColors.js';
import Icon from '../ui/Icon.jsx';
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

/** One subject's card. The rows stay (hidden) while it's closed, so a half-typed new name isn't lost. */
function SubjectTopics({ subject, topics, defaultOpen, ...rowProps }) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();
  return (
    <Card padding={0} data-testid="topic-subject" data-subject={subject}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full cursor-pointer items-center gap-3 rounded-(--radius-container) p-4 text-left hover:bg-(--color-background-muted)/50 focus-visible:-outline-offset-2"
      >
        <span className="grid min-w-0 flex-1 gap-1">
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: subjectColor(subject) }} aria-hidden="true" />
            <Heading level={3} className="min-w-0 wrap-break-word">
              {subject}
            </Heading>
          </span>
          <Text type="supporting" color="secondary">
            {summaryText(topics)}
          </Text>
        </span>
        <Icon name="chevron" className={`h-5 w-5 shrink-0 text-(--color-icon-secondary) ${open ? '-rotate-90' : 'rotate-90'}`} />
      </button>
      <ul id={contentId} hidden={!open} className="mx-4 divide-y divide-(--color-border) border-t border-(--color-border)">
        {topics.map((topic) => (
          <TopicRow key={topic.id} topic={topic} {...rowProps} />
        ))}
      </ul>
    </Card>
  );
}

export default function TopicList({ topics, readOnly = false, onRename, onDelete, emptyText, title = 'Your topics' }) {
  const groups = new Map();
  for (const topic of topics) groups.set(topic.subject, [...(groups.get(topic.subject) ?? []), topic]);
  const subjects = [...groups.keys()].sort((a, b) => a.localeCompare(b));
  const mastered = topics.filter((t) => t.masteredOn).length;
  const startOpen = subjects.length === 1 || topics.length <= OPEN_UP_TO;

  return (
    <VStack as="section" gap={3} data-testid="topic-list">
      <div className="flex items-baseline justify-between gap-2">
        <Heading level={2}>{title}</Heading>
        {topics.length > 0 && (
          <Text color="secondary">
            {topics.length} · {mastered} mastered
          </Text>
        )}
      </div>
      {topics.length === 0 && (
        <Card>
          <Text as="p" display="block" color="secondary" textWrap="pretty">
            {emptyText}
          </Text>
        </Card>
      )}
      {subjects.map((subject) => (
        <SubjectTopics
          key={subject}
          subject={subject}
          topics={groups.get(subject).sort(byNextDue)}
          defaultOpen={startOpen}
          readOnly={readOnly}
          onRename={onRename}
          onDelete={onDelete}
        />
      ))}
    </VStack>
  );
}
