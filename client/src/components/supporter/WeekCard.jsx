// Supporter view "This week": total + small Mon–Sun bars + how many days hit the goal.
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { VStack } from '@astryxdesign/core/VStack';
import { formatDuration } from '../../utils/format.js';
import WeekBars from '../stats/WeekBars.jsx';

export default function WeekCard({ week, goalMinutes }) {
  return (
    <Card data-testid="week-card">
      <VStack gap={3}>
        <div className="flex items-baseline justify-between gap-3">
          <Heading level={2}>This week</Heading>
          <span className="text-base font-semibold tabular-nums">{formatDuration(week.totalMinutes)}</span>
        </div>
        <WeekBars days={week.days} goalMinutes={goalMinutes} compact />
        {goalMinutes > 0 && (
          <p className="text-(--color-text-secondary)">
            Hit the {formatDuration(goalMinutes)} goal on {week.goalHitDays} of {week.elapsedDays} {week.elapsedDays === 1 ? 'day' : 'days'} so far.
          </p>
        )}
      </VStack>
    </Card>
  );
}
