// The month's day boxes, Monday first. Colour = how much was studied (owner's streak rule):
//   grey nothing · light blue some · blue a streak day (≥ half the goal) · full blue = goal reached (calendarColors.js)
// Today has a dark ring, exam days a small flag, the selected day a blue outline. Each box is a button, 44px high on a phone.
import { formatDuration } from '../../utils/format.js';
import Icon from '../ui/Icon.jsx';
import { LEVEL_STYLE, LEVEL_TEXT, TODAY_RING } from './calendarColors.js';

/** The mark on a day with an exam (also in the legend). */
export function ExamFlag({ className = '' }) {
  return (
    <span className={`flex h-4.5 w-4.5 items-center justify-center rounded-full bg-(--color-text-primary) text-(--color-background-surface) ${className}`} aria-hidden="true">
      <Icon name="flag" className="h-3 w-3" />
    </span>
  );
}

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const ariaDate = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

function describe(cell) {
  const date = ariaDate.format(new Date(`${cell.date}T00:00:00Z`));
  const study = cell.isFuture ? '' : cell.minutes > 0 ? `${formatDuration(cell.minutes)}, ${LEVEL_TEXT[cell.level]}` : 'no study';
  const exam = cell.exams.length ? `exam: ${cell.exams.join(', ')}` : '';
  return [date, cell.isToday ? 'today' : '', study, exam].filter(Boolean).join(', ');
}

export default function MonthGrid({ weeks, selectedDate, onSelect }) {
  return (
    <div role="grid" aria-label="Study calendar" className="select-none">
      <div role="row" className="grid grid-cols-7 gap-1.5 pb-1">
        {WEEKDAYS.map((label, i) => (
          <span key={i} role="columnheader" className="text-center text-sm text-(--color-text-secondary)">
            {label}
          </span>
        ))}
      </div>
      {weeks.map((week, w) => (
        <div role="row" key={w} className="grid grid-cols-7 gap-1.5 pt-1.5">
          {week.map((cell, i) =>
            cell ? (
              <button
                key={cell.date}
                type="button"
                role="gridcell"
                aria-selected={cell.date === selectedDate}
                aria-label={describe(cell)}
                data-date={cell.date}
                data-level={cell.level}
                onClick={() => onSelect(cell.date)}
                className={`relative flex h-11 w-full cursor-pointer flex-col items-center justify-center rounded-(--radius-element) text-sm font-semibold tabular-nums sm:aspect-square sm:h-auto
                  ${cell.isFuture ? 'text-(--color-text-secondary) ring-1 ring-(--color-border) ring-inset' : LEVEL_STYLE[cell.level]}
                  ${cell.isToday ? TODAY_RING : ''}
                  ${cell.date === selectedDate ? 'outline-2 outline-offset-2 outline-(--color-text-accent)' : ''}`}
              >
                {cell.day}
                {cell.exams.length > 0 && <ExamFlag className="absolute -top-1.5 -right-1" />}
              </button>
            ) : (
              <span key={`pad-${w}-${i}`} role="gridcell" aria-hidden="true" />
            ),
          )}
        </div>
      ))}
    </div>
  );
}
