// What a day of study was made of, in two parts used by the History list and the calendar's day:
// its subjects in one line (colour dot + time), and its sessions one by one.
import { formatDuration, formatTime } from '../../utils/format.js';
import { subjectColor } from '../../utils/subjectColors.js';

export function DaySubjects({ subjects }) {
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-(--color-text-secondary)">
      {subjects.map((s) => (
        <span key={s.subject} className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: subjectColor(s.subject) }} aria-hidden="true" />
          {s.subject} {formatDuration(s.minutes)}
        </span>
      ))}
    </span>
  );
}

export function DaySessions({ sessions }) {
  return (
    <ul className="divide-y divide-(--color-border) text-sm">
      {sessions.map((session) => (
        <li key={session.id} className="flex items-center gap-3 py-2.5">
          <span className="min-w-0 flex-1">
            <span className="block wrap-break-word">{session.subject}</span>
            <span className="block text-(--color-text-secondary)">
              {formatTime(session.startTime)}
              {session.endTime ? ` – ${formatTime(session.endTime)}` : ' (in progress)'}
              {session.status === 'auto-stopped' && ' · auto-stopped'}
            </span>
          </span>
          <span className="font-semibold tabular-nums">{formatDuration(session.durationMinutes)}</span>
        </li>
      ))}
    </ul>
  );
}
