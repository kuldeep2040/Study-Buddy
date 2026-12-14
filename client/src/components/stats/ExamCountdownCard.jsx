// Stats (top): the next exam's countdown. Owner (2026-12-14): weeks + days left, the study hours left
// at the daily goal, and a pace check from the last 7 full days. Maths: utils/examCountdown.js.
// `exams` = upcoming first (as the API sends them); later upcoming exams are listed under "Then".
import { Link } from 'react-router-dom';
import { buildExamCountdown, formatLongDuration } from '../../utils/examCountdown.js';
import { examDateLabel, examDaysLabel, formatDuration } from '../../utils/format.js';
import Card from '../ui/Card.jsx';

const PACE_TONE = { ahead: 'text-success font-semibold', behind: 'text-ink-soft', start: 'text-ink-soft', new: 'text-muted' };

// forSupporter: no Edit link / Settings link, "their" wording, and no progress bar (supporters get only
// exam names + dates, not when an exam was added).
export default function ExamCountdownCard({ exams, goalMinutes, pace, today, forSupporter = false }) {
  const upcoming = exams.filter((exam) => exam.daysLeft >= 0);
  const next = upcoming[0];

  if (!next) {
    return (
      <Card data-testid="exam-countdown" className="flex items-center gap-3">
        <span className="text-2xl" aria-hidden="true">
          🎉
        </span>
        <p className="flex-1 text-sm text-ink-soft">
          {forSupporter ? (
            exams.length ? 'All their exams are done.' : 'No exam added yet.'
          ) : (
            <>
              {exams.length ? 'All your exams are done.' : 'No exam added yet.'}{' '}
              <Link to="/settings" className="font-semibold text-accent underline underline-offset-2">
                Add your next exam
              </Link>
            </>
          )}
        </p>
      </Card>
    );
  }

  const countdown = buildExamCountdown(next, { today, goalMinutes, pace, forSupporter });
  const later = upcoming.slice(1, 4);

  return (
    <Card data-testid="exam-countdown">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wider text-muted uppercase">Next exam</p>
          <p className="mt-1 truncate text-lg font-bold text-ink">📝 {next.name}</p>
          <p className="text-sm text-muted">{examDateLabel(next.date)}</p>
        </div>
        {!forSupporter && (
          <Link to="/settings" className="shrink-0 rounded-xl px-2 py-1 text-sm font-semibold text-accent hover:bg-surface-2">
            Edit
          </Link>
        )}
      </div>

      {next.daysLeft === 0 ? (
        <p className="mt-4 text-2xl font-bold text-ink">{forSupporter ? "🍀 It's today. Send them a good-luck boost!" : "🍀 It's today. Good luck, you've got this!"}</p>
      ) : (
        <>
          <p className="mt-4 text-3xl font-bold tracking-tight text-highlight tabular-nums" data-testid="exam-countdown-label">
            {countdown.label}
            <span className="ml-2 text-sm font-semibold text-muted">left</span>
          </p>
          {next.createdAt && (
            <div
              className="mt-3 h-2 rounded-full bg-surface-2"
              role="progressbar"
              aria-label="Time passed since you added this exam"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(countdown.progress * 100)}
            >
              <div className="h-2 rounded-full bg-highlight" style={{ width: `${countdown.progress * 100}%` }} />
            </div>
          )}

          <p className="mt-4 text-sm text-ink-soft" data-testid="exam-hours">
            ⏳ {next.daysLeft} days × {formatDuration(goalMinutes)} goal ={' '}
            <strong className="text-ink">{formatLongDuration(countdown.hoursAtGoalMinutes)}</strong> of study time ahead
          </p>
          {countdown.pace && (
            <p className={`mt-2 text-sm ${PACE_TONE[countdown.pace.tone]}`} data-testid="exam-pace">
              {countdown.pace.text}
            </p>
          )}
        </>
      )}

      {later.length > 0 && (
        <p className="mt-4 border-t border-line pt-3 text-sm text-muted" data-testid="exam-later">
          Then:{' '}
          {later.map((exam, index) => (
            <span key={exam.id ?? `${exam.name}-${exam.date}`}>
              {index > 0 && ' · '}
              <span className="font-semibold text-ink-soft">{exam.name}</span> {exam.daysLeft === 1 ? 'tomorrow' : `in ${examDaysLabel(exam.daysLeft)}`}
            </span>
          ))}
        </p>
      )}
    </Card>
  );
}
