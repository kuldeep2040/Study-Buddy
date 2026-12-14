// The exam countdown card's maths (Stats; the supporter's view too). Pure functions, no React.
// Owner (2026-12-14): weeks + days left, the study hours left at the daily goal, and a pace check
// based on the last 7 full days. Always encouraging, never shaming.
import { addDays } from './week.js';
import { istDateString } from './format.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const daysBetween = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

/** 41 → "5 weeks 6 days", 7 → "1 week", 6 → "6 days", 1 → "1 day". */
export function weeksAndDays(totalDays) {
  const weeks = Math.floor(totalDays / 7);
  const days = totalDays % 7;
  const parts = [];
  if (weeks > 0) parts.push(`${weeks} ${weeks === 1 ? 'week' : 'weeks'}`);
  if (days > 0 || weeks === 0) parts.push(`${days} ${days === 1 ? 'day' : 'days'}`);
  return parts.join(' ');
}

/**
 * Average study minutes per day over the last 7 FULL days (today isn't over, so it's left out).
 * A new student isn't punished for days before they started: if their very first study day is inside
 * the window (`hasOlderHistory` false), only days from that first day on are averaged.
 * → { averageMinutes, daysCounted } (daysCounted 0 = no study at all yet)
 */
export function recentDailyAverage(historyDays, { today, hasOlderHistory }) {
  const windowStart = addDays(today, -7);
  const studied = historyDays.filter((day) => day.date >= windowStart && day.date < today && day.totalMinutes > 0);
  if (studied.length === 0) return { averageMinutes: 0, daysCounted: hasOlderHistory ? 7 : 0 };
  const firstDay = hasOlderHistory ? windowStart : studied.map((day) => day.date).sort()[0];
  const daysCounted = daysBetween(firstDay, today); // firstDay … yesterday
  const total = studied.reduce((sum, day) => sum + day.totalMinutes, 0);
  return { averageMinutes: total / daysCounted, daysCounted };
}

/**
 * @param exam    { name, date, daysLeft, createdAt } (an UPCOMING exam: daysLeft ≥ 0)
 * @param pace    recentDailyAverage() result
 * @returns {
 *   label,                     "5 weeks 6 days" | "Tomorrow" | "Today"
 *   progress,                  0…1, from the day the exam was added to exam day
 *   hoursAtGoalMinutes,        days left × daily goal (null on exam day)
 *   pace: { tone: 'ahead' | 'behind' | 'start' | 'new', text } | null
 * }
 */
export function buildExamCountdown(exam, { today, goalMinutes, pace, forSupporter = false }) {
  const { daysLeft } = exam;
  const addedOn = istDateString(exam.createdAt ?? today);
  const span = daysBetween(addedOn, exam.date);
  const progress = span > 0 ? Math.min(1, Math.max(0, daysBetween(addedOn, today) / span)) : 1;
  const label = daysLeft === 0 ? 'Today' : daysLeft === 1 ? 'Tomorrow' : weeksAndDays(daysLeft);

  if (daysLeft === 0) return { label, progress: 1, hoursAtGoalMinutes: null, pace: null };

  // Study days left: today … the day before the exam = daysLeft days.
  const hoursAtGoalMinutes = daysLeft * goalMinutes;
  return { label, progress, hoursAtGoalMinutes, pace: paceCheck(pace, { daysLeft, goalMinutes, forSupporter }) };
}

// The supporter sees the same numbers about the student ("their"), with a nudge to encourage them.
function paceCheck({ averageMinutes, daysCounted }, { daysLeft, goalMinutes, forSupporter }) {
  if (daysCounted === 0) {
    return { tone: 'new', text: forSupporter ? 'Their pace shows up here after their first study day.' : 'Your pace shows up here after your first study day. Every hour counts! 🚀' };
  }
  const average = Math.round(averageMinutes);
  if (average === 0) {
    return {
      tone: 'start',
      text: forSupporter ? 'No study in the last 7 days. A boost might help them get started! 💪' : 'No study in the last 7 days. Start with one session today, every hour counts! 💪',
    };
  }
  if (average >= goalMinutes) {
    const text = forSupporter ? `On goal pace: ${fmt(average)} a day lately. 🎉` : `You're on goal pace: ${fmt(average)} a day lately. Keep it up! 🎉`;
    return { tone: 'ahead', text, averageMinutes: average };
  }
  const text = forSupporter
    ? `At their pace lately (${fmt(average)} a day) that's about ${fmt(average * daysLeft)}. ${fmt(goalMinutes - average)} more a day would reach their goal.`
    : `At your pace lately (${fmt(average)} a day) that's about ${fmt(average * daysLeft)}. Adding ${fmt(goalMinutes - average)} a day gets you to your goal 💪`;
  return { tone: 'behind', text, averageMinutes: average };
}

/** Same as formatDuration, but long totals stay short: 6540 min → "109h" (minutes don't matter there). */
function fmt(minutes) {
  const total = Math.round(minutes);
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  if (hours >= 20) return `${Math.round(total / 60)}h`;
  if (hours === 0) return `${mins}m`;
  return mins === 0 ? `${hours}h` : `${hours}h ${mins}m`;
}
export { fmt as formatLongDuration };
