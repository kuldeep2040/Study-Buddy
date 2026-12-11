// Shown after Stop (or when the app finds a session was auto-stopped while it was closed):
// what he just did + where he stands for the day.
import { AUTO_STOP_HOURS, formatDuration, todayIst } from '../../utils/format.js';
import CoverTopicForm from './CoverTopicForm.jsx';

/** The headline, by how the session ended. */
function headline(session, percent) {
  if (session.status === 'auto-stopped') {
    return session.autoStopReason === 'long-pause'
      ? '⏸️ Session ended after a pause of over an hour'
      : `⏹️ Session reached the ${AUTO_STOP_HOURS}-hour limit`;
  }
  return percent >= 100 ? '🏆 Daily goal reached!' : '🎉 Nice work!';
}

export default function SessionSummaryCard({ summary, onClose }) {
  const { session, todayTotalMinutes, dailyGoalMinutes } = summary;
  const percent = dailyGoalMinutes ? Math.round((todayTotalMinutes / dailyGoalMinutes) * 100) : 0;
  const longPause = session.status === 'auto-stopped' && session.autoStopReason === 'long-pause';
  // A session counts for the day it STARTED: one that ran past midnight belongs to yesterday.
  const dayLabel = !summary.date || summary.date === todayIst() ? 'Today' : 'Yesterday';
  const dayWord = dayLabel === 'Today' ? "today's" : "yesterday's";

  return (
    <div className="rounded-3xl bg-success-soft p-4 ring-1 ring-success-line" role="status" data-testid="session-summary">
      <div className="flex items-start justify-between gap-2">
        <p className="font-bold text-ink">
          {headline(session, percent)}
        </p>
        <button type="button" onClick={onClose} aria-label="Close summary" className="-mt-2 -mr-2 min-h-11 min-w-11 rounded-xl text-muted hover:bg-surface/60">
          ✕
        </button>
      </div>

      {longPause && (
        <p className="mt-1 text-sm text-ink-soft">
          It stopped when the pause began, so only your study time counts. Tap Start when you&apos;re back.
        </p>
      )}

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div>
          <dt className="truncate text-xs text-muted">{session.subject}</dt>
          <dd className="text-lg font-bold text-ink tabular-nums">{formatDuration(session.durationMinutes)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">{dayLabel}</dt>
          <dd className="text-lg font-bold text-ink tabular-nums">{formatDuration(todayTotalMinutes)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Daily goal</dt>
          <dd className="text-lg font-bold text-ink tabular-nums">{percent}%</dd>
        </div>
      </dl>

      <div className="mt-3 h-2 rounded-full bg-success-line" role="progressbar" aria-valuenow={Math.min(percent, 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Daily goal progress">
        <div className="h-2 rounded-full bg-success" style={{ width: `${Math.min(percent, 100)}%` }} />
      </div>
      <p className="mt-2 text-sm text-success">
        {percent >= 100
          ? `You studied ${formatDuration(todayTotalMinutes)} of your ${formatDuration(dailyGoalMinutes)} goal. Amazing!`
          : `${formatDuration(dailyGoalMinutes - todayTotalMinutes)} to go to reach ${dayWord} ${formatDuration(dailyGoalMinutes)} goal.`}
      </p>
      {session.durationMinutes >= 1 && <CoverTopicForm session={session} />}
    </div>
  );
}
