// What a SUPPORTER sees. Read-only, and built field by field (never raw student documents).
import { SupportLink } from '../models/SupportLink.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { getTodaySummary } from './session.service.js';
import { getStreak } from './stats.service.js';
import { listExamsForSupporter } from './exam.service.js';
import { getOrCreateSettings } from './settings.service.js';
import { listNotices } from './link.service.js';
import { countSentToday, listRepliesForSupporter } from './boost.service.js';
import { hasNotificationsOn } from './push.service.js';
import { BOOST_DAILY_LIMIT } from '../utils/boostPresets.js';

/**
 * Supporter dashboard:
 *   students → ACTIVE links, each with today's summary
 *   notices  → old "X declined / removed you" messages not dismissed yet (legacy: students can't
 *              decline or remove anymore, but such messages may still exist from before)
 */
export async function getSupporterDashboard(supporter) {
  const [links, notices] = await Promise.all([
    SupportLink.find({ supporterId: supporter.id, status: 'active' }).populate('studentId', 'name').sort({ activatedAt: -1 }).lean(),
    listNotices(supporter, 'supporter'),
  ]);

  const students = await Promise.all(
    links
      .filter((link) => link.studentId) // skip deleted accounts
      .map(async (link) => ({
        ...(await buildStudentOverview({ id: link.studentId._id.toString(), name: link.studentId.name })),
        linkId: link._id.toString(),
        linkedAt: link.activatedAt,
        telegramConnected: Boolean(link.telegramChatId),
      })),
  );

  return { students, notices };
}

/** Read-only view of ONE student. Only call after requireLinkedStudent has checked the link! */
export async function getStudentOverview(studentId, linkId, supporterId) {
  const [student, link, boostsSentToday, boostReplies] = await Promise.all([
    User.findById(studentId).lean(),
    SupportLink.findById(linkId).select('telegramChatId').lean(),
    countSentToday(supporterId, studentId),
    listRepliesForSupporter(supporterId, studentId),
  ]);
  if (!student) throw new AppError(404, 'Student not found');
  return {
    ...(await buildStudentOverview({ id: student._id.toString(), name: student.name })),
    linkId,
    telegramConnected: Boolean(link?.telegramChatId),
    // The supporter's OWN boost count (not student data), so the card can say "7 left today",
    // and the student's replies to THIS supporter's boosts (what the student chose to send back).
    boosts: { sentToday: boostsSentToday, dailyLimit: BOOST_DAILY_LIMIT, replies: boostReplies },
  };
}

/**
 * Today's data a supporter may see. Every field here must be listed in the student's
 * "What your supporters can see" card (client SharingInfoCard) — transparency rule.
 */
async function buildStudentOverview(student) {
  const [today, settings] = await Promise.all([getTodaySummary(student), getOrCreateSettings(student.id)]);
  const [streak, exams, notificationsOn] = await Promise.all([
    getStreak(student), // after getTodaySummary, which already ran the lazy auto-stop
    listExamsForSupporter(student.id),
    hasNotificationsOn(student.id),
  ]);
  const running = today.activeSession; // may have started yesterday (before midnight)
  const lastFinished = today.sessions.find((s) => s.status !== 'active'); // sessions are newest first
  return {
    studentId: student.id,
    name: student.name,
    date: today.date,
    todayTotalMinutes: today.totalMinutes,
    dailyGoalMinutes: settings.dailyGoalMinutes, // shared since the redesign (owner OK'd, 2026-11-06)
    // Shared since 2026-12-14 (owner OK'd). Numbers only, no per-day details.
    streak: {
      current: streak.current,
      best: streak.best,
      todayCounts: streak.todayCounts,
      qualifyMinutes: streak.qualifyMinutes,
    },
    // Shared since 2026-12-14 (owner OK'd): exam names + dates (upcoming first), for the countdown
    // and the month calendar. Nothing else about the exams.
    exams,
    // Shared since 2027-01-02 (owner): on / off only, so a supporter knows if a boost reaches the student
    // while the app is closed. null = push isn't set up on the server.
    notificationsOn,
    // Timing data only (start, pauses, Pomodoro lengths), so the supporter's screen can show the
    // same live timer / "Paused" / "On a break" as the student's — via utils/sessionClock.js.
    activeSession: running
      ? { subject: running.subject, startTime: running.startTime, mode: running.mode, pomodoro: running.pomodoro, pauses: running.pauses }
      : null,
    lastSession: lastFinished
      ? {
          subject: lastFinished.subject,
          startTime: lastFinished.startTime,
          endTime: lastFinished.endTime,
          durationMinutes: lastFinished.durationMinutes,
        }
      : null,
  };
}
