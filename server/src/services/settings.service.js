// The student's settings: exam, daily goal, "require a supporter", and onboarding.
import { Settings } from '../models/Settings.js';
import { ROLES, User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { toIstDateString } from '../utils/time.js';
import { Exam } from '../models/Exam.js';
import { getHeadlineExam, setNextExam } from './exam.service.js';

/**
 * Returns the student's Settings, creating it with defaults if it's somehow missing
 * ("upsert" = update if it exists, insert if it doesn't). Normally it's created at signup.
 */
export async function getOrCreateSettings(userId) {
  return Settings.findOneAndUpdate(
    { userId },
    { $setOnInsert: { userId } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  );
}

/**
 * What the browser receives. examName / examDate / examDaysLeft describe the HEADLINE exam (the next
 * one, or the latest if all are over): since 2026-12-14 exams live in their own list (/api/exams),
 * and these three fields stay so older screens (onboarding, Home chip, invite text) keep working.
 */
function toSettingsView(settings, exam) {
  return {
    examName: exam?.name ?? '',
    examDate: exam?.date ?? null,
    examDaysLeft: exam?.daysLeft ?? null,
    dailyGoalMinutes: settings.dailyGoalMinutes,
    requireSupporterBeforeStudy: settings.requireSupporterBeforeStudy,
    pomodoro: {
      focusMinutes: settings.pomodoro.focusMinutes,
      shortBreakMinutes: settings.pomodoro.shortBreakMinutes,
      longBreakMinutes: settings.pomodoro.longBreakMinutes,
      roundsBeforeLongBreak: settings.pomodoro.roundsBeforeLongBreak,
    },
    soundEnabled: settings.soundEnabled,
    pushShowText: settings.pushShowText,
    nightSummaryEnabled: settings.nightSummaryEnabled,
  };
}

export async function getSettings(userId) {
  const [settings, exam] = await Promise.all([getOrCreateSettings(userId), getHeadlineExam(userId)]);
  return toSettingsView(settings, exam);
}

/** Updates only the fields that were sent (they're already validated by zod). */
export async function updateSettings(userId, changes) {
  if (changes.examDate && changes.examDate < toIstDateString()) {
    // 'YYYY-MM-DD' strings compare correctly as text.
    throw new AppError(400, "The exam date can't be in the past", [
      { field: 'examDate', message: "The exam date can't be in the past" },
    ]);
  }
  // The exam isn't stored in Settings anymore: the old fields edit the next exam in the list.
  const { examName, examDate, ...settingsChanges } = changes;
  if (examName !== undefined || examDate !== undefined) await setNextExam(userId, { name: examName, date: examDate });

  const settings = await getOrCreateSettings(userId);
  settings.set(settingsChanges);
  await settings.save();
  return toSettingsView(settings, await getHeadlineExam(userId));
}

/**
 * Supporter → also a student: adds the student profile, so the student setup (exam, subjects, goal)
 * may save things. It counts as ready only after completeOnboarding. Calling it again changes nothing.
 */
export async function addStudentProfile(user) {
  if (!user.onboardingCompleted) throw new AppError(409, 'Please finish setting up your account first');
  if (!user.roles.includes('student')) {
    await getOrCreateSettings(user.id);
    await User.updateOne({ _id: user.id }, { $set: { roles: ROLES } }); // the other one of two = both
  }
  return (await User.findById(user.id)).toJSON();
}

/**
 * Marks the setup of one profile as done (default: the one chosen at signup). Students must have told
 * us about their exam first.
 */
export async function completeOnboarding(user, profile = user.role) {
  if (!user.roles.includes(profile)) throw new AppError(403, "You don't have this profile yet");
  if (profile === 'student') {
    if (!(await Exam.exists({ userId: user.id }))) {
      throw new AppError(400, 'Please add your exam name and date first');
    }
  }
  // Only set it if it isn't set yet, so calling this twice keeps the FIRST completion time.
  const doneAt = profile === user.role ? 'onboardingCompletedAt' : 'secondProfileReadyAt';
  await User.updateOne({ _id: user.id, [doneAt]: null }, { $set: { [doneAt]: new Date() } });
  return (await User.findById(user.id)).toJSON();
}
