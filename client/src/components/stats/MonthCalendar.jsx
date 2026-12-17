// Stats → "Month" (and, read-only, the supporter's student view): a calendar of one month.
// ‹ › move between months: back to the first month with study, forward to the last exam's month
// (so it doubles as the exam calendar). Tap a day for its details. Maths: utils/month.js.
import { useMemo, useState } from 'react';
import { useMonthHistory } from '../../hooks/useMonthHistory.js';
import { addMonths, buildMonth, monthLabel, monthOf } from '../../utils/month.js';
import { formatDuration, examDateLabel } from '../../utils/format.js';
import Card from '../ui/Card.jsx';
import Button from '../ui/Button.jsx';
import Spinner from '../ui/Spinner.jsx';
import Icon from '../ui/Icon.jsx';
import MonthGrid from './MonthGrid.jsx';
import { LEGEND } from './calendarColors.js';
import CalendarDayDetail from './CalendarDayDetail.jsx';
import SubjectBreakdown from './SubjectBreakdown.jsx';

function Tile({ label, value }) {
  return (
    <div className="rounded-2xl bg-surface-2 px-3 py-2">
      <p className="text-xs text-muted">{label}</p>
      <p className="font-bold text-ink tabular-nums">{value}</p>
    </div>
  );
}

export default function MonthCalendar({ fetchHistory, cacheKey = null, goalMinutes, exams = [], today, forSupporter = false }) {
  const currentMonth = monthOf(today);
  const [month, setMonth] = useState(currentMonth);
  const [selectedDate, setSelectedDate] = useState(today);
  const history = useMonthHistory(fetchHistory, month, currentMonth, cacheKey);

  // Forward: up to this month or the month of the last exam, whichever is later.
  const lastMonth = exams.reduce((latest, exam) => (monthOf(exam.date) > latest ? monthOf(exam.date) : latest), currentMonth);
  const canGoBack = month > currentMonth || (history.data ? history.data.nextBefore !== null : false);
  const canGoForward = month < lastMonth;

  const view = useMemo(
    () => (history.data ? buildMonth(history.data.days, { month, today, goalMinutes, exams }) : null),
    [history.data, month, today, goalMinutes, exams],
  );
  const selected = view?.weeks.flat().find((cell) => cell?.date === selectedDate) ?? null;

  function go(step) {
    const next = addMonths(month, step);
    setMonth(next);
    // Select today in this month, else the first exam in it, else nothing.
    const examThere = exams.find((exam) => monthOf(exam.date) === next);
    setSelectedDate(next === currentMonth ? today : (examThere?.date ?? null));
  }

  const navButton = 'flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-surface-2 disabled:opacity-30';

  return (
    <div className="space-y-4">
      <Card data-testid="month-card">
        <div className="flex items-center justify-between gap-2">
          <button type="button" className={navButton} onClick={() => go(-1)} disabled={!canGoBack} aria-label="Previous month">
            <Icon name="back" className="h-5 w-5" />
          </button>
          <h2 className="text-lg font-bold text-ink" data-testid="month-title" aria-live="polite">
            {monthLabel(month)}
          </h2>
          <button type="button" className={navButton} onClick={() => go(1)} disabled={!canGoForward} aria-label="Next month">
            <Icon name="back" className="h-5 w-5 rotate-180" />
          </button>
        </div>

        {history.status === 'error' && !history.data ? (
          <div className="space-y-3 py-6 text-center">
            <p className="text-ink-soft">Could not load this month.</p>
            <Button onClick={history.refresh}>Try again</Button>
          </div>
        ) : !view ? (
          <p className="flex items-center justify-center gap-3 py-16 text-muted">
            <Spinner className="h-5 w-5 text-accent" /> Loading the month…
          </p>
        ) : (
          <>
            {view.elapsedDays > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2" data-testid="month-summary">
                <Tile label="Studied" value={formatDuration(view.totalMinutes)} />
                <Tile label="Days studied" value={`${view.studiedDays} / ${view.elapsedDays}`} />
                <Tile label="Daily average" value={formatDuration(view.dailyAverage)} />
                <Tile label="Goal hit" value={`${view.goalHitDays} ${view.goalHitDays === 1 ? 'day' : 'days'}`} />
                <Tile label="Streak days" value={`🔥 ${view.streakDays}`} />
                <Tile label="Best day" value={view.bestDay ? formatDuration(view.bestDay.minutes) : '–'} />
              </div>
            )}
            <div className="mt-4">
              <MonthGrid weeks={view.weeks} selectedDate={selectedDate} onSelect={setSelectedDate} />
            </div>
            <ul className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted" aria-label="Colours">
              {LEGEND.map((item) => (
                <li key={item.label} className="flex items-center gap-1">
                  <span className={`h-3 w-3 rounded ${item.style}`} aria-hidden="true" /> {item.label}
                </li>
              ))}
              <li className="flex items-center gap-1">
                <span className="h-3 w-3 rounded ring-2 ring-highlight ring-inset" aria-hidden="true" /> Today
              </li>
              <li>📝 Exam</li>
            </ul>
            {selected && (
              <div className="mt-4">
                <CalendarDayDetail cell={selected} goalMinutes={goalMinutes} forSupporter={forSupporter} />
              </div>
            )}
            {view.elapsedDays === 0 && (
              <p className="mt-3 text-sm text-muted">
                {exams.some((exam) => monthOf(exam.date) === month)
                  ? `Exams this month: ${exams.filter((exam) => monthOf(exam.date) === month).map((exam) => `${exam.name} (${examDateLabel(exam.date)})`).join(', ')}.`
                  : 'This month is still ahead.'}
              </p>
            )}
          </>
        )}
      </Card>

      {view && view.elapsedDays > 0 && (
        <SubjectBreakdown subjects={view.subjects} emptyText={forSupporter ? 'No study time this month.' : 'No study time this month yet. Your subjects will show up here.'} />
      )}
    </div>
  );
}
