// One day (a row) in the history list: date, total, subjects. Tap to see that day's sessions.
import { useId, useState } from 'react';
import { formatDuration, todayIst } from '../../utils/format.js';
import Icon from '../ui/Icon.jsx';
import { DaySessions, DaySubjects } from './DaySessions.jsx';

const dayFormatter = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short' });

function dayLabel(date) {
  const today = todayIst();
  const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);
  if (date === today) return 'Today';
  if (date === yesterday) return 'Yesterday';
  return dayFormatter.format(new Date(`${date}T12:00:00+05:30`)); // e.g. "Mon, 3 Nov"
}

export default function HistoryDay({ day }) {
  const [open, setOpen] = useState(false);
  const contentId = useId();

  return (
    <li data-testid="history-day" data-date={day.date}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-16 w-full cursor-pointer items-center gap-3 px-4 py-3 text-left hover:bg-(--color-background-muted)/50 focus-visible:-outline-offset-2"
      >
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="font-semibold">{dayLabel(day.date)}</span>
          <DaySubjects subjects={day.subjects} />
        </span>
        <span className="font-semibold tabular-nums">{formatDuration(day.totalMinutes)}</span>
        <Icon name="chevron" className={`h-5 w-5 shrink-0 text-(--color-icon-secondary) ${open ? '-rotate-90' : 'rotate-90'}`} />
      </button>
      <div id={contentId} hidden={!open} className="mx-4 border-t border-(--color-border) pb-1 pl-4">
        {open && <DaySessions sessions={day.sessions} />}
      </div>
    </li>
  );
}
