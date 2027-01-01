// The main tile of a student's page: what they're doing right now, today's
// live total vs their daily goal, the streak and their last session.
import { Card } from '@astryxdesign/core/Card';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useLiveStudentStats } from '../../hooks/useLiveStudentStats.js';
import { formatDuration, formatTime } from '../../utils/format.js';
import { subjectColor } from '../../utils/subjectColors.js';
import { liveStreak } from '../../utils/streak.js';
import StreakChip from '../home/StreakChip.jsx';
import LiveStatusText from './LiveStatusText.jsx';

export default function TodayProgressCard({ student, serverTime, receivedAt }) {
  const { view, totalMinutes } = useLiveStudentStats(student, serverTime, receivedAt);
  const goal = student.dailyGoalMinutes;
  const left = Math.max(0, goal - totalMinutes);
  const last = student.lastSession;
  const streak = liveStreak(student.streak, totalMinutes);

  return (
    <Card className="main-tile" data-testid="today-progress">
      <VStack gap={3}>
        <LiveStatusText subject={student.activeSession?.subject} view={view} />
        <div>
          <p className="text-(--color-text-secondary)">Today</p>
          <p className="flex flex-wrap items-baseline gap-x-2.5">
            <Text type="display-2" hasTabularNumbers>
              {formatDuration(totalMinutes)}
            </Text>
            {goal > 0 && <span className="text-base text-(--color-text-secondary)">of {formatDuration(goal)} goal</span>}
          </p>
        </div>
        {goal > 0 && (
          <>
            <ProgressBar
              label="Daily goal"
              value={Math.min(totalMinutes, goal)}
              max={goal}
              hasValueLabel={left > 0}
              formatValueLabel={() => `${formatDuration(left)} to go`}
            />
            {left <= 0 && <p className="font-semibold">Goal reached today! 🏆</p>}
            <div>
              <StreakChip streak={streak} forSupporter />
            </div>
          </>
        )}

        <div className="border-t border-(--color-text-primary)/15 pt-3">
          {last ? (
            <>
              <p className="text-sm text-(--color-text-secondary)">Last session</p>
              <div className="flex items-baseline justify-between gap-3">
                <p className="min-w-0">
                  <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: subjectColor(last.subject) }} aria-hidden="true" />
                  <span className="font-semibold wrap-break-word">{last.subject}</span>{' '}
                  <span className="whitespace-nowrap text-(--color-text-secondary)">
                    · {formatTime(last.startTime)} – {formatTime(last.endTime)}
                  </span>
                </p>
                <span className="shrink-0 font-semibold tabular-nums">{formatDuration(last.durationMinutes)}</span>
              </div>
            </>
          ) : (
            <p className="text-(--color-text-secondary)">No finished sessions yet today.</p>
          )}
        </div>
      </VStack>
    </Card>
  );
}
