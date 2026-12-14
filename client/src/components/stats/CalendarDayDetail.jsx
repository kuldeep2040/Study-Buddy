// The day tapped on the month calendar: total vs the goal, subjects, sessions, and any exam that day.
import { formatDuration, formatTime, friendlyDay, examDateLabel } from '../../utils/format.js';
import { subjectColor } from '../../utils/subjectColors.js';

const LEVEL_NOTE = ['', '', '🔥 Counted for the streak', '🏆 Goal reached'];

export default function CalendarDayDetail({ cell, goalMinutes, forSupporter = false }) {
  const day = cell.history;
  const when = friendlyDay(cell.date);
  const title = ['today', 'tomorrow', 'yesterday'].includes(when) ? `${when[0].toUpperCase()}${when.slice(1)} · ${examDateLabel(cell.date)}` : examDateLabel(cell.date);

  return (
    <div className="rounded-2xl bg-surface-2 p-3" data-testid="calendar-day" aria-live="polite">
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-semibold text-ink">{title}</p>
        {!cell.isFuture && (
          <p className="text-sm tabular-nums">
            <span className="font-bold text-ink">{formatDuration(cell.minutes)}</span>
            <span className="text-muted"> / {formatDuration(goalMinutes)}</span>
          </p>
        )}
      </div>

      {cell.exams.map((name) => (
        <p key={name} className="mt-2 text-sm font-semibold text-highlight">
          📝 {name}
          {cell.isToday ? ' · today, good luck! 🍀' : ''}
        </p>
      ))}
      {LEVEL_NOTE[cell.level] && <p className="mt-1 text-sm font-semibold text-success">{LEVEL_NOTE[cell.level]}</p>}

      {cell.isFuture ? (
        cell.exams.length === 0 && <p className="mt-1 text-sm text-muted">Coming up.</p>
      ) : !day ? (
        <p className="mt-1 text-sm text-muted">{forSupporter ? 'No study this day.' : 'No study this day. That\'s okay, tomorrow is a new one.'}</p>
      ) : (
        <>
          <p className="mt-2 flex flex-wrap gap-1.5">
            {day.subjects.map((s) => (
              <span key={s.subject} className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-xs text-ink-soft">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: subjectColor(s.subject) }} aria-hidden="true" />
                {s.subject} {formatDuration(s.minutes)}
              </span>
            ))}
          </p>
          <ul className="mt-2 divide-y divide-line">
            {day.sessions.map((session) => (
              <li key={session.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0 truncate text-ink">{session.subject}</span>
                <span className="text-muted">
                  {formatTime(session.startTime)}
                  {session.endTime ? ` – ${formatTime(session.endTime)}` : ' (in progress)'}
                </span>
                <span className="font-semibold text-ink-soft tabular-nums">{formatDuration(session.durationMinutes)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
