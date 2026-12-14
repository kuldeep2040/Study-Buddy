// The 11 PM "day summary": WHEN it's shown and WHAT it says.
//
// ⚠️ This file exists TWICE, identical: server/src/utils/daySummary.js (the push notification) and
// client/src/utils/daySummary.js (the popup). Keep them the same! No imports, so it runs in both.
//
// Owner (2026-12-14): at 11 PM tell the student how much they studied today, and motivate them to
// do more. The wording is always encouraging, never shaming (CLAUDE.md core principle).

/** The summary is shown from 23:00 to midnight, India time. */
export const DAY_SUMMARY_HOUR = 23;

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** The IST hour (0–23) of an instant in ms. */
export function istHourOf(nowMs) {
  return new Date(nowMs + IST_OFFSET_MS).getUTCHours();
}

/** Is it summary time (23:00–23:59 IST)? */
export function isDaySummaryTime(nowMs) {
  return istHourOf(nowMs) === DAY_SUMMARY_HOUR;
}

/** Whole minutes left until midnight IST (60 at 23:00, 1 at 23:59:30). */
export function minutesUntilIstMidnight(nowMs) {
  const msIntoDay = (nowMs + IST_OFFSET_MS) % DAY_MS;
  return Math.ceil((DAY_MS - msIntoDay) / 60000);
}

/** Same output as formatDuration in format.js: 75 → "1h 15m", 120 → "2h", 45 → "45m". */
function duration(minutes) {
  const total = Math.max(0, Math.round(minutes || 0));
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  if (hours === 0) return `${mins}m`;
  return mins === 0 ? `${hours}h` : `${hours}h ${mins}m`;
}

/**
 * @param todayMinutes      study minutes today
 * @param goalMinutes       the daily goal
 * @param streak            { current, todayCounts, qualifyMinutes }: `current` INCLUDES today when
 *                          today counts (server getStreak / client liveStreak give exactly that)
 * @param minutesLeftToday  minutes until midnight: can the streak still be saved?
 * @returns { kind: 'goal' | 'streak' | 'some' | 'none', title, body, canSave }
 *   canSave = the streak would end at midnight, but there's still time to save it
 */
export function buildDaySummary({ todayMinutes, goalMinutes, streak, minutesLeftToday }) {
  const studied = Math.round(todayMinutes || 0); // rounded like everywhere else ("what you see counts")
  const { current, todayCounts, qualifyMinutes } = streak;

  if (studied >= goalMinutes) {
    return {
      kind: 'goal',
      title: '🎉 Goal done!',
      body: `You studied ${duration(studied)} today. ${current >= 2 ? `🔥 ${current}-day streak, see you tomorrow!` : 'Amazing work, see you tomorrow!'}`,
      canSave: false,
    };
  }

  if (todayCounts) {
    return {
      kind: 'streak',
      title: current >= 2 ? `🔥 Streak kept: ${current} days!` : '🔥 Streak started!',
      body: `${duration(studied)} today. Just ${duration(goalMinutes - studied)} short of your goal. Tomorrow, let's go for the full ${duration(goalMinutes)}!`,
      canSave: false,
    };
  }

  // Below the bar. `current` is the run up to yesterday; it ends at midnight unless today counts.
  const stillNeeded = qualifyMinutes - studied;
  const canSave = current > 0 && stillNeeded <= minutesLeftToday;

  if (studied === 0) {
    return {
      kind: 'none',
      title: "🌙 No study today, and that's okay",
      body: canSave
        ? `There's still time to save your ${current}-day streak: ${duration(stillNeeded)} before midnight. You can do it! 💪`
        : 'Tomorrow is a fresh start ✨ Even a short session gets you going.',
      canSave,
    };
  }

  return {
    kind: 'some',
    title: `🌙 You studied ${duration(studied)} today`,
    body: canSave
      ? `Your ${current}-day streak needs ${duration(stillNeeded)} more before midnight. You can do it! 💪`
      : `Good that you showed up! Let's aim for a bit more tomorrow 💪 Your goal is ${duration(goalMinutes)}.`,
    canSave,
  };
}
