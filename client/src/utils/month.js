// "This month" maths for the Stats calendar and the supporter's view. Pure functions (no React).
// Months are calendar months in India time; a month is written 'YYYY-MM'. Input: days from the
// history API, [{ date, totalMinutes, subjects: [{ subject, minutes }], sessions }] (only days WITH study).
import { addDays } from './week.js';
import { dayCounts } from './streak.js';

/** '2026-12-14' → '2026-12' */
export const monthOf = (date) => date.slice(0, 7);

/** '2026-12' + 1 → '2027-01'; '2026-01' − 1 → '2025-12'. */
export function addMonths(month, count) {
  const [year, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(year, m - 1 + count, 1));
  return d.toISOString().slice(0, 7);
}

/** '2026-02' → 28 */
export function daysInMonth(month) {
  const [year, m] = month.split('-').map(Number);
  return new Date(Date.UTC(year, m, 0)).getUTCDate();
}

const monthFormatter = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
/** '2026-12' → "December 2026" */
export function monthLabel(month) {
  return monthFormatter.format(new Date(`${month}-01T00:00:00Z`));
}

/** What to ask the history API for: the whole month → { days, before } (before = the 1st of next month). */
export function monthWindow(month) {
  return { days: daysInMonth(month), before: `${addMonths(month, 1)}-01` };
}

/**
 * How full a day is, for its colour (owner's streak rule: half the goal counts):
 *   0 nothing · 1 some study (below half the goal) · 2 streak day (≥ half) · 3 goal reached
 * Rounded like everywhere else, so what you SEE is what counts.
 */
export function dayLevel(minutes, goalMinutes) {
  const rounded = Math.round(minutes || 0);
  if (rounded === 0) return 0;
  if (goalMinutes > 0 && rounded >= goalMinutes) return 3;
  if (dayCounts(rounded, Math.ceil(goalMinutes / 2))) return 2;
  return 1;
}

/**
 * Everything the month view shows.
 * @param historyDays  the month's days from the history API
 * @param exams        [{ name, date }] (any month; only this month's are used)
 * @returns {
 *   weeks: [[cell|null × 7]]  Monday first; null = padding before the 1st / after the last day
 *     cell = { date, day, minutes, level, isToday, isFuture, exams: [names], history (the API day or null) }
 *   totalMinutes, studiedDays, elapsedDays, dailyAverage, goalHitDays, streakDays,
 *   bestDay: { date, minutes } | null, subjects: [{ subject, minutes, percent }]
 * }
 */
export function buildMonth(historyDays, { month, today, goalMinutes, exams = [] }) {
  const byDate = new Map(historyDays.map((day) => [day.date, day]));
  const examsOn = new Map();
  for (const exam of exams) {
    if (monthOf(exam.date) !== month) continue;
    examsOn.set(exam.date, [...(examsOn.get(exam.date) ?? []), exam.name]);
  }

  const first = `${month}-01`;
  const length = daysInMonth(month);
  const cells = Array.from({ length }, (_, i) => {
    const date = addDays(first, i);
    const history = byDate.get(date) ?? null;
    const minutes = history?.totalMinutes ?? 0;
    return {
      date,
      day: i + 1,
      minutes,
      level: dayLevel(minutes, goalMinutes),
      isToday: date === today,
      isFuture: date > today,
      exams: examsOn.get(date) ?? [],
      history,
    };
  });

  // Monday-first grid: how many empty boxes before the 1st (Mon 0 … Sun 6).
  const lead = (new Date(`${first}T12:00:00Z`).getUTCDay() + 6) % 7;
  const boxes = [...Array(lead).fill(null), ...cells];
  while (boxes.length % 7) boxes.push(null);
  const weeks = [];
  for (let i = 0; i < boxes.length; i += 7) weeks.push(boxes.slice(i, i + 7));

  const elapsed = cells.filter((cell) => !cell.isFuture);
  const totalMinutes = elapsed.reduce((sum, cell) => sum + cell.minutes, 0);
  const best = elapsed.reduce((top, cell) => (cell.minutes > (top?.minutes ?? 0) ? cell : top), null);

  const subjectTotals = new Map();
  for (const cell of elapsed) {
    for (const s of cell.history?.subjects ?? []) subjectTotals.set(s.subject, (subjectTotals.get(s.subject) ?? 0) + s.minutes);
  }
  const subjects = [...subjectTotals]
    .map(([subject, minutes]) => ({ subject, minutes, percent: totalMinutes ? Math.round((minutes / totalMinutes) * 100) : 0 }))
    .sort((a, b) => b.minutes - a.minutes);

  return {
    weeks,
    totalMinutes,
    studiedDays: elapsed.filter((cell) => cell.level > 0).length,
    elapsedDays: elapsed.length,
    dailyAverage: elapsed.length ? totalMinutes / elapsed.length : 0,
    goalHitDays: elapsed.filter((cell) => cell.level === 3).length,
    streakDays: elapsed.filter((cell) => cell.level >= 2).length,
    bestDay: best ? { date: best.date, minutes: best.minutes } : null,
    subjects,
  };
}
