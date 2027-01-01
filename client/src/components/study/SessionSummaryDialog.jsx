// The popup after Stop (or when the app finds a session was auto-stopped while it was closed): what
// the student just did, where they stand for the day, and "What did you cover?" for the revision planner.
import { Button } from '@astryxdesign/core/Button';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { AUTO_STOP_HOURS, formatDuration, todayIst } from '../../utils/format.js';
import Icon from '../ui/Icon.jsx';
import Popup from '../ui/Popup.jsx';
import CoverTopicForm from './CoverTopicForm.jsx';

/** The headline and its icon, by how the session ended. */
function headline(session, percent) {
  if (session.status === 'auto-stopped') {
    return session.autoStopReason === 'long-pause'
      ? { icon: 'pause', title: 'Session ended after a pause of over an hour' }
      : { icon: 'stop', title: `Session reached the ${AUTO_STOP_HOURS}-hour limit` };
  }
  return percent >= 100 ? { icon: 'trophy', title: 'Daily goal reached!' } : { icon: 'check', title: 'Nice work!' };
}

/** One number of the summary, with what it is underneath. */
function Figure({ label, value }) {
  return (
    <div className="flex min-w-0 flex-col-reverse">
      <dt className="truncate text-sm text-(--color-text-secondary)">{label}</dt>
      <dd>
        <Text type="large" hasTabularNumbers>
          {value}
        </Text>
      </dd>
    </div>
  );
}

export default function SessionSummaryDialog({ summary, onClose }) {
  const { session, todayTotalMinutes, dailyGoalMinutes } = summary;
  const percent = dailyGoalMinutes ? Math.round((todayTotalMinutes / dailyGoalMinutes) * 100) : 0;
  const longPause = session.status === 'auto-stopped' && session.autoStopReason === 'long-pause';
  // A session counts for the day it STARTED: one that ran past midnight belongs to yesterday.
  const dayLabel = !summary.date || summary.date === todayIst() ? 'Today' : 'Yesterday';
  const dayWord = dayLabel === 'Today' ? "today's" : "yesterday's";

  const { icon, title } = headline(session, percent);

  return (
    <Popup open title={title} icon={<Icon name={icon} className="h-6 w-6 text-(--color-icon-accent)" />} onClose={onClose} testId="session-summary">
      {longPause && (
        <Text as="p" display="block" textWrap="pretty">
          It stopped when the pause began, so only your study time counts. Tap Start when you&apos;re back.
        </Text>
      )}

      <dl className="grid grid-cols-3 gap-3">
        <Figure label={session.subject} value={formatDuration(session.durationMinutes)} />
        <Figure label={dayLabel} value={formatDuration(todayTotalMinutes)} />
        <Figure label="Daily goal" value={`${percent}%`} />
      </dl>

      <VStack gap={2}>
        <ProgressBar label="Daily goal progress" isLabelHidden value={Math.min(percent, 100)} />
        <Text as="p" display="block" textWrap="pretty">
          {percent >= 100
            ? `You studied ${formatDuration(todayTotalMinutes)} of your ${formatDuration(dailyGoalMinutes)} goal. Amazing!`
            : `${formatDuration(dailyGoalMinutes - todayTotalMinutes)} to go to reach ${dayWord} ${formatDuration(dailyGoalMinutes)} goal.`}
        </Text>
      </VStack>
      {session.durationMinutes >= 1 && <CoverTopicForm session={session} />}
      <Button variant="primary" width="100%" onClick={onClose} label="Done" />
    </Popup>
  );
}
