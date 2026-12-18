// Study history grouped by IST calendar day. The SAME function serves the student's own History
// page and a linked supporter's view, so both always see exactly the same thing.
import mongoose from 'mongoose';
import { Session } from '../models/Session.js';
import { env } from '../config/env.js';
import { addDays, istDayStart, toIstDateString } from '../utils/time.js';
import { sessionClock } from '../utils/sessionClock.js';

const MAX_SESSION_MINUTES = env.AUTO_STOP_HOURS * 60;
const HISTORY_DAYS_PER_PAGE = 5; // the History list's page size

/** Only the fields history needs — never the raw document. */
function toSessionView(session, now) {
  // A running session counts its study time so far (pauses and breaks excluded), capped at the limit.
  const runningMinutes = Math.min(sessionClock(session, now.getTime()).studiedMs / 60000, MAX_SESSION_MINUTES);
  return {
    id: session._id.toString(),
    subject: session.subject,
    startTime: session.startTime,
    endTime: session.endTime,
    durationMinutes: session.status === 'active' ? runningMinutes : session.durationMinutes || 0,
    status: session.status,
    mode: session.mode ?? 'normal',
  };
}

/** Sessions (newest first) → one entry per IST day they STARTED on (same rule as "today"). */
function groupByDay(sessions, now) {
  const byDate = new Map();
  for (const raw of sessions) {
    const session = toSessionView(raw, now);
    const date = toIstDateString(raw.startTime);
    if (!byDate.has(date)) byDate.set(date, { date, totalMinutes: 0, subjectMinutes: new Map(), sessions: [] });
    const day = byDate.get(date);
    day.totalMinutes += session.durationMinutes;
    day.subjectMinutes.set(session.subject, (day.subjectMinutes.get(session.subject) || 0) + session.durationMinutes);
    day.sessions.push(session);
  }

  // newest first, because sessions were sorted that way
  return [...byDate.values()].map(({ subjectMinutes, ...day }) => ({
    ...day,
    subjects: [...subjectMinutes]
      .map(([subject, minutes]) => ({ subject, minutes }))
      .sort((a, b) => b.minutes - a.minutes), // most-studied subject first
  }));
}

/**
 * Days that have study sessions, newest first, in the window [before − days, before).
 * `before` defaults to tomorrow (so today is included). Pass the returned `nextBefore` to get older days.
 *
 * → { days: [{ date, totalMinutes, subjects: [{ subject, minutes }], sessions: [...] }],
 *     range: { from, to }, nextBefore: 'YYYY-MM-DD' | null }
 */
export async function getHistory(studentId, { days = 14, before } = {}, now = new Date()) {
  const windowEnd = before ?? addDays(toIstDateString(now), 1);
  const windowStart = addDays(windowEnd, -days);

  const [sessions, hasOlder] = await Promise.all([
    Session.find({
      userId: studentId,
      startTime: { $gte: istDayStart(windowStart), $lt: istDayStart(windowEnd) },
    })
      .sort({ startTime: -1 })
      .lean(),
    Session.exists({ userId: studentId, startTime: { $lt: istDayStart(windowStart) } }),
  ]);

  return {
    days: groupByDay(sessions, now),
    range: { from: windowStart, to: addDays(windowEnd, -1) },
    nextBefore: hasOlder ? windowStart : null,
  };
}

/**
 * One page of the History list: HISTORY_DAYS_PER_PAGE days that HAVE sessions (empty days are
 * skipped, so a page is never blank), newest first. Page 1 = the most recent study days.
 *
 * → { days: [...same shape as above], page, totalPages, totalDays }
 */
export async function getHistoryPage(studentId, { page }, now = new Date()) {
  const perPage = HISTORY_DAYS_PER_PAGE;
  // MongoDB lists the student's study dates itself (one tiny row per day), and counts them.
  const [result] = await Session.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(String(studentId)) } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$startTime', timezone: '+05:30' } } } },
    { $sort: { _id: -1 } },
    { $facet: { total: [{ $count: 'n' }], dates: [{ $skip: (page - 1) * perPage }, { $limit: perPage }] } },
  ]);
  const totalDays = result.total[0]?.n ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalDays / perPage));
  const dates = result.dates.map((row) => row._id); // newest first
  if (dates.length === 0) return { days: [], page, totalPages, totalDays };

  // Every session from the oldest of these days up to the end of the newest one.
  const sessions = await Session.find({
    userId: studentId,
    startTime: { $gte: istDayStart(dates.at(-1)), $lt: istDayStart(addDays(dates[0], 1)) },
  })
    .sort({ startTime: -1 })
    .lean();

  return { days: groupByDay(sessions, now), page, totalPages, totalDays };
}
