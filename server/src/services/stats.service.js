// Stats that need the student's WHOLE history (not just a week): for now, the study streak.
// The same function serves the student and a linked supporter's overview (read-only).
import mongoose from 'mongoose';
import { Session } from '../models/Session.js';
import { env } from '../config/env.js';
import { toIstDateString } from '../utils/time.js';
import { sessionClock } from '../utils/sessionClock.js';
import { computeStreak, streakQualifyMinutes } from '../utils/streak.js';
import { getActiveSession } from './session.service.js';
import { getOrCreateSettings } from './settings.service.js';

const MAX_SESSION_MINUTES = env.AUTO_STOP_HOURS * 60;

/**
 * Study minutes per IST day, for ALL of the student's sessions.
 * MongoDB adds them up itself ($group), so only one small row per day comes back, not every session.
 * A running session is added separately, with its study time so far (same rule as "today").
 */
async function minutesPerDay(student, now) {
  // Read the running session first: it may auto-stop it (then it's a finished session below).
  const active = await getActiveSession(student);

  const rows = await Session.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(student.id), status: { $ne: 'active' } } },
    {
      $group: {
        // The IST day the session STARTED on (same rule as "today" and history).
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$startTime', timezone: '+05:30' } },
        minutes: { $sum: { $ifNull: ['$durationMinutes', 0] } },
      },
    },
  ]);
  const byDate = new Map(rows.map((row) => [row._id, row.minutes]));

  if (active) {
    const date = toIstDateString(new Date(active.startTime));
    const runningMinutes = Math.min(sessionClock(active, now.getTime()).studiedMs / 60000, MAX_SESSION_MINUTES);
    byDate.set(date, (byDate.get(date) || 0) + runningMinutes);
  }
  return byDate;
}

/**
 * → { current, best, todayCounts, todayMinutes, goalMinutes, qualifyMinutes }
 *   current      days in a row that counted (up to today if today counts, else up to yesterday)
 *   todayCounts  today already reached the bar (the browser also works this out LIVE while a
 *                session runs: see client utils/streak.js)
 */
export async function getStreak(student, now = new Date()) {
  const [byDate, settings] = await Promise.all([minutesPerDay(student, now), getOrCreateSettings(student.id)]);
  const today = toIstDateString(now);
  const goalMinutes = settings.dailyGoalMinutes;
  const qualifyMinutes = streakQualifyMinutes(goalMinutes);
  return {
    ...computeStreak(byDate, today, qualifyMinutes),
    todayMinutes: byDate.get(today) || 0,
    goalMinutes,
    qualifyMinutes,
  };
}
