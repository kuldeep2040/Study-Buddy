// The month's day boxes, Monday first. Colour = how much was studied (owner's streak rule):
//   grey nothing · light teal some · teal a streak day (≥ half the goal) · full teal = goal reached (calendarColors.js)
// Today has an orange ring, exam days a 📝, the selected day a dark ring. Each box is a 44px button.
import { formatDuration } from '../../utils/format.js';
import { LEVEL_STYLE, LEVEL_TEXT } from './calendarColors.js';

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
          <span key={i} role="columnheader" className="text-center text-xs font-semibold text-muted">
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
                className={`relative flex aspect-square min-h-11 flex-col items-center justify-center rounded-xl text-sm font-semibold tabular-nums transition
                  ${cell.isFuture ? 'text-faint ring-1 ring-line ring-inset' : LEVEL_STYLE[cell.level]}
                  ${cell.isToday ? 'ring-2 ring-highlight ring-inset' : ''}
                  ${cell.date === selectedDate ? 'outline-2 outline-offset-2 outline-ink' : ''}`}
              >
                {cell.day}
                {cell.exams.length > 0 && (
                  <span className="absolute -top-1.5 -right-1 text-xs leading-none" aria-hidden="true">
                    📝
                  </span>
                )}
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
