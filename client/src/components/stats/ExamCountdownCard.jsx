// Stats (top): the next exam's countdown, on the main tile. Owner (2026-12-14): weeks + days left, the study hours left
// at the daily goal, and a pace check from the last 7 full days. Maths: utils/examCountdown.js.
// `exams` = upcoming first (as the API sends them); later upcoming exams are listed under "Then".
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Link } from '@astryxdesign/core/Link';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { buildExamCountdown, formatLongDuration } from '../../utils/examCountdown.js';
import { examDateLabel, examDaysLabel, formatDuration } from '../../utils/format.js';
import Icon from '../ui/Icon.jsx';

const PACE_TONE = { ahead: 'font-semibold text-(--color-text-accent)', behind: '', start: '', new: 'text-(--color-text-secondary)' };

// forSupporter: no Edit link / Settings link, "their" wording, and no progress bar (supporters get only
// exam names + dates, not when an exam was added).
export default function ExamCountdownCard({ exams, goalMinutes, pace, today, forSupporter = false }) {
  const upcoming = exams.filter((exam) => exam.daysLeft >= 0);
  const next = upcoming[0];

  const tile = { className: 'main-tile', 'data-testid': 'exam-countdown' };

  if (!next) {
    return (
      <Card {...tile}>
        <div className="flex gap-3">
          <Icon name="calendar" className="h-6 w-6 shrink-0 text-(--color-icon-accent)" />
          <p>
            {forSupporter ? (
              exams.length ? 'All their exams are done.' : 'No exam added yet.'
            ) : (
              <>
                {exams.length ? 'All your exams are done.' : 'No exam added yet.'}{' '}
                <Link href="/settings" type="inherit" weight="semibold" hasUnderline>
                  Add your next exam
                </Link>
              </>
            )}
          </p>
        </div>
      </Card>
    );
  }

  const countdown = buildExamCountdown(next, { today, goalMinutes, pace, forSupporter });
  const later = upcoming.slice(1, 4);

  return (
    <Card {...tile}>
      <VStack gap={3}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm text-(--color-text-secondary)">Next exam</p>
            <Heading level={2} className="wrap-break-word">
              {next.name}
            </Heading>
            <p className="text-sm text-(--color-text-secondary)">{examDateLabel(next.date)}</p>
          </div>
          {!forSupporter && (
            <Link href="/settings" type="inherit" weight="semibold" className="-my-2.5 -mr-2 flex min-h-11 shrink-0 items-center px-2">
              Edit
            </Link>
          )}
        </div>

        {next.daysLeft === 0 ? (
          <Text as="p" display="block" type="large" weight="semibold" textWrap="pretty">
            {forSupporter ? "It's today. Send them a good-luck boost!" : "It's today. Good luck, you've got this!"}
          </Text>
        ) : (
          <>
            <p data-testid="exam-countdown-label">
              <span className="font-(family-name:--font-family-heading) text-2xl leading-tight font-bold tracking-tight tabular-nums">{countdown.label}</span>
              <span className="ml-2 text-(--color-text-secondary)">left</span>
            </p>
            {next.createdAt && <ProgressBar label="Time passed since you added this exam" isLabelHidden value={Math.round(countdown.progress * 100)} />}
            <div className="grid gap-1">
              <p data-testid="exam-hours">
                {next.daysLeft} days × {formatDuration(goalMinutes)} goal = <strong className="font-semibold">{formatLongDuration(countdown.hoursAtGoalMinutes)}</strong> of study
                time ahead
              </p>
              {countdown.pace && (
                <p className={PACE_TONE[countdown.pace.tone]} data-testid="exam-pace">
                  {countdown.pace.text}
                </p>
              )}
            </div>
          </>
        )}

        {later.length > 0 && (
          <p className="text-sm text-(--color-text-secondary)" data-testid="exam-later">
            Then:{' '}
            {later.map((exam, index) => (
              <span key={exam.id ?? `${exam.name}-${exam.date}`}>
                {index > 0 && ' · '}
                <span className="font-semibold text-(--color-text-primary)">{exam.name}</span> {exam.daysLeft === 1 ? 'tomorrow' : `in ${examDaysLabel(exam.daysLeft)}`}
              </span>
            ))}
          </p>
        )}
      </VStack>
    </Card>
  );
}
