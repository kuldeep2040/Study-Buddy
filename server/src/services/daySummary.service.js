// The 11 PM day summary PUSH (the in-app popup is decided in the browser, see client
// components/home/DaySummaryDialog.jsx). Owner, 2026-12-14.
//
// Called every 20 s by the ticker (jobs/pomodoroTicker.js) and by the cron job as a backup. Outside
// 23:00–23:59 IST it returns at once without touching the database, so the frequent calls cost nothing.
//
// Once a day per student: Settings.nightSummarySentOn is set to today with a filter that only matches
// if it ISN'T today yet ("claim, then send"). If the ticker and the cron job run at the same moment,
// only one of them wins the update, so only one push goes out.
import { PushSubscription } from '../models/PushSubscription.js';
import { Settings } from '../models/Settings.js';
import { User } from '../models/User.js';
import { pushEnabled } from '../config/env.js';
import { rolesOf } from '../utils/profiles.js';
import { toIstDateString } from '../utils/time.js';
import { buildDaySummary, isDaySummaryTime, minutesUntilIstMidnight } from '../utils/daySummary.js';
import { getActiveSession } from './session.service.js';
import { getStreak } from './stats.service.js';
import { pushDaySummary } from './studentPush.service.js';

/**
 * Sends today's summary to every student who has push on a device, has the summary turned on, hasn't
 * had it today, and isn't studying right now (a running session is retried on the next tick: when it's
 * stopped before midnight, the summary still comes).
 * `onlyUserIds`: tests pass their own users, so a test never sends anything to a real student.
 * → number of students it was sent to
 */
export async function sendDaySummaries(now = new Date(), { onlyUserIds } = {}) {
  if (!pushEnabled || !isDaySummaryTime(now.getTime())) return 0;
  const today = toIstDateString(now);

  // Only students with at least one device (the push needs one); supporters never have Settings.
  const withDevices = await PushSubscription.distinct('userId', onlyUserIds ? { userId: { $in: onlyUserIds } } : {});
  if (withDevices.length === 0) return 0;
  const notYet = { nightSummaryEnabled: { $ne: false }, nightSummarySentOn: { $ne: today } };
  const candidates = await Settings.find({ userId: { $in: withDevices }, ...notYet }).select('userId').lean();

  let sent = 0;
  for (const { userId } of candidates) {
    try {
      const user = await User.findById(userId).select('name role roles').lean();
      if (!user || !rolesOf(user).includes('student')) continue;
      const student = { id: userId.toString(), name: user.name };

      // Reading the running session also auto-stops it if it's over the limit (normal lazy rule).
      if (await getActiveSession(student)) continue; // still studying: try again on the next tick

      const claimed = await Settings.updateOne({ userId, ...notYet }, { $set: { nightSummarySentOn: today } });
      if (claimed.modifiedCount !== 1) continue; // the other job got it first

      const streak = await getStreak(student, now);
      const minutesLeftToday = minutesUntilIstMidnight(now.getTime());
      const summary = buildDaySummary({ todayMinutes: streak.todayMinutes, goalMinutes: streak.goalMinutes, streak, minutesLeftToday });
      await pushDaySummary(userId, summary, minutesLeftToday);
      sent += 1;
    } catch (error) {
      console.error(`[day-summary] failed for one student: ${error.message}`);
    }
  }
  if (sent > 0) console.info(`[day-summary] sent to ${sent} student(s)`);
  return sent;
}
