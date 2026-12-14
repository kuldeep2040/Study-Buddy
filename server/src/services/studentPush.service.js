// WHAT we push to a student's devices (the texts), like telegram.service.js does for supporters.
// HOW it's delivered (encryption, VAPID, dead devices) lives in push.service.js.
// Every function here never throws, and the callers run it in the background.
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { getOrCreateSettings } from './settings.service.js';
import { sendPushToUser } from './push.service.js';
import { formatDuration } from '../utils/format.js';

// Timer alerts share one tag, so a new one REPLACES the previous (no pile of old timer alerts).
// The app's own in-page alert (utils/alerts.js notify) uses the same tag.
const TIMER_TAG = 'study-buddy-timer';

const HOUR = 60 * 60;

/**
 * 💪 A supporter sent a boost (from the app or Telegram).
 * Respects Settings → "Show boost messages on the lock screen": when off, the notification
 * says only "You got a boost" (no name, no text), so people around the phone can't read it.
 */
export async function pushBoostReceived({ studentId, supporterId, text }) {
  try {
    const [settings, supporter] = await Promise.all([
      getOrCreateSettings(studentId),
      User.findById(supporterId).select('name').lean(),
    ]);
    const message = settings.pushShowText
      ? { title: `💪 Boost from ${supporter?.name ?? 'your supporter'}`, body: text }
      : { title: '💪 You got a boost', body: 'Open Study Buddy to read it.' };
    // Same tag: a second boost replaces the first notification (the app lists them all).
    // 1 day TTL: if the phone is off, it's still nice to get it later today.
    return await sendPushToUser(studentId, { ...message, tag: 'boost', kind: 'boost' }, { ttlSeconds: 24 * HOUR });
  } catch (error) {
    console.error(`[push] boost notification failed: ${error.message}`);
    return null;
  }
}

/** ⏹️ A session was ended automatically (4h of study, or a pause of over an hour). */
export async function pushSessionAutoStopped(studentId, session) {
  try {
    const studied = formatDuration(session.durationMinutes);
    const body =
      session.autoStopReason === 'long-pause'
        ? `Your ${session.subject} session ended because it was paused for over an hour. You studied ${studied} 👍`
        : `Your ${session.subject} session stopped after ${env.AUTO_STOP_HOURS} hours of study. Great effort! Take a break, then start a new one 💪`;
    return await sendPushToUser(
      studentId,
      { title: '⏹️ Session stopped', body, tag: 'session', kind: 'auto-stop' },
      { ttlSeconds: 12 * HOUR },
    );
  } catch (error) {
    console.error(`[push] auto-stop notification failed: ${error.message}`);
    return null;
  }
}

/**
 * 🍅 A Pomodoro focus round ended → break time. `urgency: 'high'` asks the phone to deliver at
 * once even in battery saver. TTL = the break length: arriving after the break is over is useless.
 */
export async function pushRoundDone(studentId, session, round, breakMinutes) {
  try {
    const minutes = Math.round(breakMinutes);
    const isLong = round % session.pomodoro.roundsBeforeLongBreak === 0;
    const body = isLong ? `Long break: ${minutes} min. You earned it 🌟` : `Take a ${minutes}-min break ☕`;
    return await sendPushToUser(
      studentId,
      { title: `🍅 Round ${round} done!`, body, tag: TIMER_TAG, kind: 'timer' },
      { ttlSeconds: Math.max(60, minutes * 60), urgency: 'high' },
    );
  } catch (error) {
    console.error(`[push] round-done notification failed: ${error.message}`);
    return null;
  }
}

/**
 * 🌙 The 11 PM day summary (texts from utils/daySummary.js, the same as the app's popup).
 * TTL = until midnight: a summary of "today" that arrives tomorrow would be confusing.
 */
export async function pushDaySummary(studentId, summary, minutesLeftToday) {
  try {
    return await sendPushToUser(
      studentId,
      { title: summary.title, body: summary.body, tag: 'day-summary', kind: 'day-summary' },
      { ttlSeconds: Math.max(60, minutesLeftToday * 60) },
    );
  } catch (error) {
    console.error(`[push] day-summary notification failed: ${error.message}`);
    return null;
  }
}

/** ⏰ The break is over: time for the next round (he still has to tap "Start next round"). */
export async function pushBreakOver(studentId, session, nextRound) {
  try {
    return await sendPushToUser(
      studentId,
      { title: '⏰ Break over!', body: `Tap to start round ${nextRound} of ${session.subject} 💪`, tag: TIMER_TAG, kind: 'timer' },
      { ttlSeconds: 15 * 60, urgency: 'high' },
    );
  } catch (error) {
    console.error(`[push] break-over notification failed: ${error.message}`);
    return null;
  }
}
