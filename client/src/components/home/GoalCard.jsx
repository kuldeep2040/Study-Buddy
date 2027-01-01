// Today's study time against the daily goal: the big number, an encouraging line and a bar that
// fills up (live, while a session runs). Part of the study sheet on Home.
// Wording is always positive (core principle: encourage, never shame).
import { HStack } from '@astryxdesign/core/HStack';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { formatDuration } from '../../utils/format.js';

function encouragement(progress) {
  if (progress >= 1) return 'Goal reached! Amazing work today. 🏆';
  if (progress >= 0.5) return 'Past halfway. One more focused block keeps you on track.';
  if (progress >= 0.25) return 'Building momentum. Keep it going!';
  if (progress > 0) return 'Good start! Every minute counts.';
  return 'Fresh day, fresh start. Pick a subject and begin.';
}

export default function GoalCard({ totalMinutes, goalMinutes }) {
  const progress = goalMinutes ? totalMinutes / goalMinutes : 0;
  const left = Math.max(0, goalMinutes - totalMinutes);

  return (
    <VStack as="section" gap={3} aria-label="Daily goal" data-testid="goal-card">
      <VStack gap={1}>
        <HStack gap={2} vAlign="end" wrap="wrap">
          <Text type="display-2" hasTabularNumbers>
            {formatDuration(totalMinutes)}
          </Text>
          <Text type="large" color="secondary">
            of {formatDuration(goalMinutes)}
          </Text>
        </HStack>
        <Text as="p" display="block" textWrap="pretty">
          {encouragement(progress)}
        </Text>
      </VStack>
      <ProgressBar
        label="Daily goal"
        value={Math.min(totalMinutes, goalMinutes)}
        max={goalMinutes || 1}
        hasValueLabel={left > 0}
        formatValueLabel={() => `${formatDuration(left)} to go`}
      />
    </VStack>
  );
}
