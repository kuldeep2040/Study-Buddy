// Study streaks: how many days IN A ROW the student studied enough. Pure maths, no database.
//
// Owner's rule (2026-12-14): a day "counts" when he studied at least HALF of his daily goal
// (e.g. 2h for a 4h goal). Goals aren't saved per day, so every day is measured against the
// CURRENT goal.
//
// Today is still in progress, so it never BREAKS a streak: until today counts, the current streak is
// the run that ended yesterday. It only resets if a whole day ends below the bar.
import { addDays } from './time.js';

/** Minutes needed for a day to count: half the daily goal, rounded up (240 → 120, 45 → 23). */
export function streakQualifyMinutes(dailyGoalMinutes) {
  return Math.ceil(dailyGoalMinutes / 2);
}

/**
 * Does a day with `minutes` of study count? Rounded first, so what the app SHOWS ("2h") is what
 * counts. 119.6 minutes is displayed as "2h", so it counts too.
 */
export function dayCounts(minutes, qualifyMinutes) {
  return Math.round(minutes || 0) >= qualifyMinutes;
}

/**
 * @param minutesByDate  Map 'YYYY-MM-DD' (IST day) → study minutes that day
 * @param today          'YYYY-MM-DD' (IST)
 * @param qualifyMinutes from streakQualifyMinutes()
 * @returns { current, best, todayCounts }
 */
export function computeStreak(minutesByDate, today, qualifyMinutes) {
  const counted = new Set();
  for (const [date, minutes] of minutesByDate) {
    // Days after "today" can't exist, but a wrong clock elsewhere shouldn't inflate the streak.
    if (date <= today && dayCounts(minutes, qualifyMinutes)) counted.add(date);
  }

  const todayCounts = counted.has(today);

  // Current: walk back from today (or from yesterday, while today doesn't count yet).
  let current = 0;
  for (let day = todayCounts ? today : addDays(today, -1); counted.has(day); day = addDays(day, -1)) current += 1;

  // Best: the longest run anywhere. A run starts at a day whose previous day doesn't count.
  let best = 0;
  for (const date of counted) {
    if (counted.has(addDays(date, -1))) continue; // not the start of a run
    let length = 0;
    for (let day = date; counted.has(day); day = addDays(day, 1)) length += 1;
    best = Math.max(best, length);
  }

  return { current, best: Math.max(best, current), todayCounts };
}
