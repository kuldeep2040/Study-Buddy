// The study streak, kept LIVE in the browser. The server sends the streak as it was when it answered
// (GET /api/stats/streak, or `student.streak` in the supporter overview). While a session runs,
// today's minutes keep growing, so we check here whether today has JUST reached the bar.
// Rule (owner, 2026-12-14): a day counts at HALF the daily goal. Same rounding as server utils/streak.js.

/** Same as the server: rounded first, so what the app SHOWS ("2h") is what counts. */
export function dayCounts(minutes, qualifyMinutes) {
  return Math.round(minutes || 0) >= qualifyMinutes;
}

/**
 * @param streak            { current, best, todayCounts, qualifyMinutes } from the server (or null)
 * @param liveTodayMinutes  today's study minutes right now (incl. a running session)
 * @returns { current, best, todayCounts, minutesToGo, qualifyMinutes } | null
 *   minutesToGo = minutes still needed today for today to count (0 once it counts)
 */
export function liveStreak(streak, liveTodayMinutes) {
  if (!streak) return null;
  const { current, best, todayCounts, qualifyMinutes } = streak;
  if (todayCounts) return { current, best, todayCounts, qualifyMinutes, minutesToGo: 0 };
  if (dayCounts(liveTodayMinutes, qualifyMinutes)) {
    // Today just reached the bar: the server's `current` ended yesterday, so today adds one.
    return { current: current + 1, best: Math.max(best, current + 1), todayCounts: true, qualifyMinutes, minutesToGo: 0 };
  }
  return { current, best, todayCounts: false, qualifyMinutes, minutesToGo: qualifyMinutes - Math.round(liveTodayMinutes || 0) };
}

/** The unit after a number of days: 1 → "day", 0 / 5 → "days". */
export function dayUnit(count) {
  return count === 1 ? 'day' : 'days';
}
