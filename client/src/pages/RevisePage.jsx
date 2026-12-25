// Revise tab: the spaced-revision planner. Topics are revised 1, 3, 7 and 21 days after studying.
//   Revise today → tick what you revised (by subject, then name; undo works on today's ticks)
//   Your topics  → one card per subject (tap to open), with progress dots and what's next
//   Round +      → popup: subject + studied today/yesterday + one tap on a syllabus chapter / question, or type
import { useState } from 'react';
import { getErrorMessage } from '../api/client.js';
import { useRevisionPlanner } from '../hooks/useRevisionPlanner.js';
import { useSubjects } from '../hooks/useSubjects.js';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import Icon from '../components/ui/Icon.jsx';
import RevisionTodayCard from '../components/revise/RevisionTodayCard.jsx';
import AddTopicPopup from '../components/revise/AddTopicPopup.jsx';
import TopicList from '../components/revise/TopicList.jsx';

export default function RevisePage() {
  const planner = useRevisionPlanner();
  const subjectsState = useSubjects();
  const { today, topics } = planner;
  const [adding, setAdding] = useState(false); // the add popup is open

  const failed = today.status === 'error' || topics.status === 'error' || subjectsState.status === 'error';
  const loading = !today.data || !topics.data || subjectsState.status === 'loading';

  return (
    // pb-16: the last card can scroll up clear of the round + button
    <div className="space-y-6 pb-16">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Revise</h1>
        <p className="mt-1 text-sm text-muted">Revise each topic 1, 3, 7 and 21 days after studying it. That spacing helps it stick.</p>
      </div>

      {failed && !(today.data && topics.data) ? (
        <Card className="space-y-3 text-center">
          <p className="text-ink-soft">{today.error || topics.error ? getErrorMessage(today.error || topics.error) : subjectsState.error}</p>
          <Button
            onClick={() => {
              today.refresh();
              topics.refresh();
              if (subjectsState.status === 'error') subjectsState.retry();
            }}
          >
            Try again
          </Button>
        </Card>
      ) : loading ? (
        <Card className="flex items-center justify-center gap-3 py-12 text-muted">
          <Spinner className="h-5 w-5 text-accent" /> Loading your revisions…
        </Card>
      ) : (
        <>
          <RevisionTodayCard today={today.data} busyId={planner.busyId} error={planner.error} onDone={planner.markDone} onUndo={planner.undo} />
          <TopicList
            topics={topics.data.topics}
            onRename={planner.renameTopic}
            onDelete={planner.deleteTopic}
            emptyText="No topics yet. Tap + to add what you studied, or tell us after a session, and we'll plan your revisions."
          />
          <p className="flex gap-2 px-1 text-sm text-muted">
            <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Your supporters can see your topics and revision progress (read-only).</span>
          </p>
          <AddTopicPopup
            open={adding}
            onOpen={() => setAdding(true)}
            onClose={() => setAdding(false)}
            subjects={subjectsState.subjects}
            topics={topics.data.topics}
            onAdd={planner.addTopic}
            onRemove={planner.deleteTopic}
          />
        </>
      )}
    </div>
  );
}
