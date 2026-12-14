// Sending to Telegram (+ all study-update message texts). Nothing else calls the Telegram API directly.
// The bot's replies to supporters live in telegramBot.service.js / telegramConnect.service.js and are
// sent through callTelegram() below.
//
// Golden rule: Telegram problems must NEVER break the app. Every function here catches its own
// errors, logs a short message (never the token), and carries on.
import { env } from '../config/env.js';
import { SupportLink } from '../models/SupportLink.js';
import { formatIstTime } from '../utils/time.js';
import { formatDuration, formatHoursMinutes, formatMarks, formatPercent } from '../utils/format.js';

const TELEGRAM_TIMEOUT_MS = 8000; // don't wait forever if Telegram is slow

/**
 * Calls one Telegram Bot API method (sendMessage, answerCallbackQuery, editMessageText…).
 * Returns true if Telegram accepted it, false otherwise. Never throws.
 */
export async function callTelegram(method, body) {
  try {
    const response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TELEGRAM_TIMEOUT_MS),
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.ok) {
      console.error(`[telegram] ${method} failed (HTTP ${response.status}): ${data.description || 'no details'}`);
      return false;
    }
    return true;
  } catch (error) {
    // Network error or timeout. error.message never contains the URL/token for fetch errors.
    const reason = error.name === 'TimeoutError' ? `timed out after ${TELEGRAM_TIMEOUT_MS}ms` : error.message;
    console.error(`[telegram] ${method} failed: ${reason}`);
    return false;
  }
}

/**
 * Sends one plain-text message. `extra` can add e.g. { reply_markup } (buttons under the message).
 * Returns true if Telegram accepted it, false otherwise. Never throws.
 */
export function sendTelegramMessage(chatId, text, extra = {}) {
  return callTelegram('sendMessage', { chat_id: chatId, text, ...extra });
}

/**
 * A "💪 Send a boost" button under a message about this student. Tapping it sends our webhook a
 * callback_query with data "b:<studentId>" (see telegramBot.service.js). Telegram allows 64 bytes.
 */
export function boostButton(studentId) {
  return { reply_markup: { inline_keyboard: [[{ text: '💪 Send a boost', callback_data: `b:${studentId}` }]] } };
}

/**
 * Which chats should hear about this student? Every ACTIVE link that has connected Telegram.
 * (Ended links get nothing.) `distinct` = each chat only once, even if listed twice.
 */
async function getRecipientChatIds(studentId) {
  return SupportLink.distinct('telegramChatId', { studentId, status: 'active', telegramChatId: { $ne: null } });
}

/** Sends to ONE link's supporter, if they connected Telegram. Never throws. */
async function notifyLinkSupporter(link, text) {
  if (link?.telegramChatId) await sendTelegramMessage(link.telegramChatId, text);
}

async function notifySupporters(studentId, text, extra = {}) {
  try {
    const chatIds = await getRecipientChatIds(studentId);
    await Promise.all(chatIds.map((chatId) => sendTelegramMessage(chatId, text, extra)));
  } catch (error) {
    console.error(`[telegram] could not notify supporters: ${error.message}`);
  }
}

// --- Message templates (wording from the product spec) ---

export function notifySessionStarted(student, session) {
  const pomodoro = session.mode === 'pomodoro' ? ` (Pomodoro, ${session.pomodoro.focusMinutes}-min focus rounds)` : '';
  return notifySupporters(
    student.id,
    `📚 ${student.name} started studying ${session.subject} at ${formatIstTime(session.startTime)} IST${pomodoro}`,
    boostButton(student.id),
  );
}

export function notifySessionPaused(student, session, studiedMinutes) {
  return notifySupporters(student.id, `⏸️ ${student.name} paused ${session.subject} after ${formatDuration(studiedMinutes)} of study`);
}

export function notifySessionResumed(student, session) {
  return notifySupporters(student.id, `▶️ ${student.name} is back to ${session.subject}`);
}

export function notifyBreakStarted(student, session, round, breakMinutes) {
  return notifySupporters(
    student.id,
    `☕ ${student.name} finished focus round ${round} of ${session.subject} and is taking a ${Math.round(breakMinutes)}-min break`,
  );
}

export function notifyBreakEnded(student, session, round) {
  return notifySupporters(student.id, `🎯 ${student.name} started focus round ${round} of ${session.subject}`);
}

/** dayTotalMinutes = the total of the day the session STARTED on; isToday = false after midnight. */
export function notifySessionStopped(student, session, dayTotalMinutes, isToday = true) {
  return notifySupporters(
    student.id,
    `✅ ${student.name} finished ${session.subject}. Studied ${formatDuration(session.durationMinutes)}. ` +
      `${isToday ? "Today's" : "Yesterday's"} total: ${formatHoursMinutes(dayTotalMinutes)}`,
    boostButton(student.id),
  );
}

/**
 * The student replied to a boost → tell the supporter who sent it (if they connected Telegram).
 *   ❤️ Rahul says thanks for your boost: “Keep going! 💪”
 *   👍 Rahul replied “Okay” to your boost: “Chalo, padhai ka time! 📚”
 *   💬 Rahul replied to your boost “Chalo, padhai ka time! 📚”:
 *   Starting Physics in 10 min
 */
export function notifyBoostReplied(link, studentName, boostText, reply) {
  let text;
  if (reply.kind === 'thanks') text = `❤️ ${studentName} says thanks for your boost: “${boostText}”`;
  else if (reply.kind === 'okay') text = `👍 ${studentName} replied “Okay” to your boost: “${boostText}”`;
  else text = `💬 ${studentName} replied to your boost “${boostText}”:\n${reply.text}`;
  return notifyLinkSupporter(link, text);
}

export function notifyLinkStarted(link, studentName) {
  return notifyLinkSupporter(link, `🎉 You're now following ${studentName}. You'll get their study updates here.`);
}

export function notifySessionAutoStopped(student, session) {
  const why =
    session.autoStopReason === 'long-pause'
      ? 'ended automatically after a pause of over an hour'
      : `was auto-stopped after ${env.AUTO_STOP_HOURS} hours of study`;
  return notifySupporters(
    student.id,
    `⏹️ ${student.name}'s ${session.subject} session ${why}. Studied ${formatDuration(session.durationMinutes)}.`,
    boostButton(student.id),
  );
}

/**
 * A mock test was added (recent ones only, see mockTest.service.js). Always kind: a higher score is
 * celebrated, a lower one never called a "drop". previousPercent = the test before it (null = none
 * to compare with).
 *   📝 Rahul logged JEE Mock 4: 182/300 (60.7%), up from 55% 📈
 *   Percentile 97.21 · Rank 12,345
 */
export function notifyMockTestAdded(student, test, previousPercent = null) {
  const exam = test.examName && !test.name.toLowerCase().includes(test.examName.toLowerCase()) ? ` (${test.examName})` : '';
  let headline = `📝 ${student.name} logged ${test.name}${exam}: ${formatMarks(test.score)}/${formatMarks(test.maxScore)} (${formatPercent(test.percent)})`;
  if (previousPercent !== null) {
    if (test.percent > previousPercent) headline += `, up from ${formatPercent(previousPercent)} 📈`;
    else if (test.percent === previousPercent) headline += '. Same as last time, steady 👍';
    else headline += '. Every mock teaches something 💪';
  }
  const extras = [
    test.percentile !== null && `Percentile ${test.percentile}`,
    test.rank !== null && `Rank ${test.rank.toLocaleString('en-IN')}`,
  ].filter(Boolean);
  const text = extras.length > 0 ? `${headline}\n${extras.join(' · ')}` : headline;
  return notifySupporters(student.id, text, boostButton(student.id));
}
