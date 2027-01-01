// The day tapped on the month calendar: total vs the goal, subjects, sessions, and any exam that day.
import { formatDuration, friendlyDay, examDateLabel } from '../../utils/format.js';
import { DaySessions, DaySubjects } from '../history/DaySessions.jsx';
import Icon from '../ui/Icon.jsx';

const LEVEL_NOTE = [null, null, { icon: 'flame', text: 'Counted for the streak' }, { icon: 'trophy', text: 'Goal reached' }];

function Note({ icon, className = '', children }) {
  return (
    <p className={`flex items-center gap-1.5 text-sm font-semibold ${className}`}>
      <Icon name={icon} className="h-4.5 w-4.5 shrink-0" /> {children}
    </p>
  );
}

export default function CalendarDayDetail({ cell, goalMinutes, forSupporter = false }) {
  const day = cell.history;
  const when = friendlyDay(cell.date);
  const title = ['today', 'tomorrow', 'yesterday'].includes(when) ? `${when[0].toUpperCase()}${when.slice(1)} · ${examDateLabel(cell.date)}` : examDateLabel(cell.date);
  const note = LEVEL_NOTE[cell.level];

  return (
    <div className="grid gap-2 border-t border-(--color-border) pt-4" data-testid="calendar-day" aria-live="polite">
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-semibold">{title}</p>
        {!cell.isFuture && (
          <p className="shrink-0 tabular-nums">
            <span className="font-semibold">{formatDuration(cell.minutes)}</span>
            <span className="text-(--color-text-secondary)"> / {formatDuration(goalMinutes)}</span>
          </p>
        )}
      </div>

      {cell.exams.map((name) => (
        <Note key={name} icon="flag">
          <span>
            {name}
            {cell.isToday ? ' · today, good luck! 🍀' : ''}
          </span>
        </Note>
      ))}
      {note && (
        <Note icon={note.icon} className="text-(--color-text-accent)">
          {note.text}
        </Note>
      )}

      {cell.isFuture ? (
        cell.exams.length === 0 && <p className="text-(--color-text-secondary)">Coming up.</p>
      ) : !day ? (
        <p className="text-(--color-text-secondary)">{forSupporter ? 'No study this day.' : "No study this day. That's okay, tomorrow is a new one."}</p>
      ) : (
        <>
          <DaySubjects subjects={day.subjects} />
          <DaySessions sessions={day.sessions} />
        </>
      )}
    </div>
  );
}
