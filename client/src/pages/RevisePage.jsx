// Revise tab: the spaced-revision planner. Topics are revised 1, 3, 7 and 21 days after studying.
//   Revise today → the main tile: tick what you revised (by subject, then name; undo works on today's ticks)
//   Your topics  → one card per subject (tap to open), with progress dots and what's next
//   Round +      → popup: subject + studied today/yesterday + one tap on a syllabus chapter / question, or type
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { getErrorMessage } from '../api/client.js';
import { useRevisionPlanner } from '../hooks/useRevisionPlanner.js';
import { useSubjects } from '../hooks/useSubjects.js';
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

  // A failed re-check with everything already on screen isn't shown as an error: the old data stays.
  const failed = (today.status === 'error' || topics.status === 'error' || subjectsState.status === 'error') && !(today.data && topics.data);
  const loading = !today.data || !topics.data || subjectsState.status === 'loading';

  return (
    // pb-16: the last card can scroll up clear of the round + button
    <VStack gap={6} className="pb-16">
      <VStack gap={1}>
        <Heading level={1}>Revise</Heading>
        <Text as="p" display="block" color="secondary" textWrap="pretty">
          Revise each topic 1, 3, 7 and 21 days after studying it. That spacing helps it stick.
        </Text>
      </VStack>

      {failed || loading ? (
        <Card className="main-tile">
          {failed ? (
            <VStack gap={3} hAlign="start">
              <Text>{today.error || topics.error ? getErrorMessage(today.error || topics.error) : subjectsState.error}</Text>
              <Button
                variant="primary"
                label="Try again"
                onClick={() => {
                  today.refresh();
                  topics.refresh();
                  if (subjectsState.status === 'error') subjectsState.retry();
                }}
              />
            </VStack>
          ) : (
            <HStack gap={3} vAlign="center" hAlign="center" minHeight={160}>
              <Spinner className="h-5 w-5 text-(--color-icon-accent)" />
              <Text color="secondary">Loading your revisions…</Text>
            </HStack>
          )}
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
          <p className="flex gap-2 text-sm text-(--color-text-secondary)">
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
    </VStack>
  );
}
