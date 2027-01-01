// Stats → "Month" (and, read-only, the supporter's student view): a calendar of one month.
// ‹ › move between months: back to the first month with study, forward to the last exam's month
// (so it doubles as the exam calendar). Tap a day for its details. Maths: utils/month.js.
import { useMemo, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { IconButton } from '@astryxdesign/core/IconButton';
import { VStack } from '@astryxdesign/core/VStack';
import { useMonthHistory } from '../../hooks/useMonthHistory.js';
import { addMonths, buildMonth, monthLabel, monthOf } from '../../utils/month.js';
import { formatDuration, examDateLabel } from '../../utils/format.js';
import Spinner from '../ui/Spinner.jsx';
import Icon from '../ui/Icon.jsx';
import MonthGrid, { ExamFlag } from './MonthGrid.jsx';
import { LEGEND, TODAY_RING } from './calendarColors.js';
import CalendarDayDetail from './CalendarDayDetail.jsx';
import SubjectBreakdown from './SubjectBreakdown.jsx';

function Figure({ label, value }) {
  return (
    <div>
      <dt className="text-sm text-(--color-text-secondary)">{label}</dt>
      <dd className="flex items-center gap-1 font-(family-name:--font-family-heading) text-base leading-7 font-bold tabular-nums">{value}</dd>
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

  return (
    <VStack gap={4}>
      <Card data-testid="month-card">
        <VStack gap={4}>
          <div className="-m-2 flex items-center justify-between">
            <IconButton variant="ghost" label="Previous month" isDisabled={!canGoBack} onClick={() => go(-1)} icon={<Icon name="back" className="h-5 w-5" />} />
            <Heading level={2} data-testid="month-title" aria-live="polite">
              {monthLabel(month)}
            </Heading>
            <IconButton variant="ghost" label="Next month" isDisabled={!canGoForward} onClick={() => go(1)} icon={<Icon name="chevron" className="h-5 w-5" />} />
          </div>

          {history.status === 'error' && !history.data ? (
            <VStack gap={3} hAlign="start">
              <p>Could not load this month.</p>
              <Button variant="primary" label="Try again" onClick={history.refresh} />
            </VStack>
          ) : !view ? (
            // About as tall as a loaded month, so the page doesn't jump
            <p className="flex min-h-96 items-center justify-center gap-3 text-(--color-text-secondary)">
              <Spinner className="h-5 w-5 text-(--color-icon-accent)" /> Loading the month…
            </p>
          ) : (
            <>
              {view.elapsedDays > 0 && (
                <dl className="grid grid-cols-3 gap-x-2 gap-y-3" data-testid="month-summary">
                  <Figure label="Studied" value={formatDuration(view.totalMinutes)} />
                  <Figure label="Days studied" value={`${view.studiedDays} / ${view.elapsedDays}`} />
                  <Figure label="Daily average" value={formatDuration(view.dailyAverage)} />
                  <Figure label="Goal hit" value={`${view.goalHitDays} ${view.goalHitDays === 1 ? 'day' : 'days'}`} />
                  <Figure
                    label="Streak days"
                    value={
                      <>
                        <Icon name="flame" className="h-4.5 w-4.5 text-(--color-text-warning)" /> {view.streakDays}
                      </>
                    }
                  />
                  <Figure label="Best day" value={view.bestDay ? formatDuration(view.bestDay.minutes) : '–'} />
                </dl>
              )}
              <MonthGrid weeks={view.weeks} selectedDate={selectedDate} onSelect={setSelectedDate} />
              <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-(--color-text-secondary)" aria-label="Colours">
                {LEGEND.map((item) => (
                  <li key={item.label} className="flex items-center gap-1.5">
                    <span className={`h-3.5 w-3.5 rounded ${item.style}`} aria-hidden="true" /> {item.label}
                  </li>
                ))}
                <li className="flex items-center gap-1.5">
                  <span className={`h-3.5 w-3.5 rounded ${TODAY_RING}`} aria-hidden="true" /> Today
                </li>
                <li className="flex items-center gap-1.5">
                  <ExamFlag /> Exam
                </li>
              </ul>
              {selected && <CalendarDayDetail cell={selected} goalMinutes={goalMinutes} forSupporter={forSupporter} />}
              {view.elapsedDays === 0 && (
                <p className="text-(--color-text-secondary)">
                  {exams.some((exam) => monthOf(exam.date) === month)
                    ? `Exams this month: ${exams.filter((exam) => monthOf(exam.date) === month).map((exam) => `${exam.name} (${examDateLabel(exam.date)})`).join(', ')}.`
                    : 'This month is still ahead.'}
                </p>
              )}
            </>
          )}
        </VStack>
      </Card>

      {view && view.elapsedDays > 0 && (
        <SubjectBreakdown subjects={view.subjects} emptyText={forSupporter ? 'No study time this month.' : 'No study time this month yet. Your subjects will show up here.'} />
      )}
    </VStack>
  );
}
