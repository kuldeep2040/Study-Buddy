// The Telegram bot's "brain": decides what to do with each update Telegram sends our webhook.
//
//   "/start <code>"            → connect Telegram (telegramConnect.service.js, unchanged)
//   tap "💪 Send a boost"      → callback "b:<studentId>"            → menu of ready-made boosts
//   tap a ready-made boost     → callback "p:<studentId>:<presetKey>" → boost sent
//   tap "✍️ Write my own"      → callback "w:<studentId>"            → their NEXT text becomes the boost
//   tap "✖️ Cancel"            → callback "x"
//   "/boost"                   → menu (or "pick a student" when they follow several)
//   "/boost <text>"            → sends that text (only when they follow exactly one student)
//   "/cancel"                  → forget a "write my own" in progress
//   anything else              → short help (telegramConnect.replyToUpdate)
//
// WHO is asking is known only from the chat: a supporter's links store their telegramChatId.
// Every action re-checks that this chat has an ACTIVE link to that student (never trust the button).
//
// decideBotActions() only DECIDES (returns a list of Telegram API calls), so it can be tested
// without Telegram; handleTelegramUpdate() then makes those calls.
import { SupportLink } from '../models/SupportLink.js';
import { AppError } from '../utils/AppError.js';
import { BOOST_PRESETS, BOOST_DAILY_LIMIT } from '../utils/boostPresets.js';
import { boostText as boostTextSchema } from '../validators/boost.schemas.js';
import { createBoost, countSentToday } from './boost.service.js';
import { replyToUpdate } from './telegramConnect.service.js';
import { callTelegram } from './telegram.service.js';

export const DRAFT_TTL_MS = 10 * 60 * 1000; // "write my own" waits 10 minutes for the text

const OBJECT_ID = /^[a-f\d]{24}$/i;

// --- tiny builders for Telegram API calls ---
const send = (chatId, text, keyboard) => ({
  method: 'sendMessage',
  body: { chat_id: chatId, text, ...(keyboard && { reply_markup: { inline_keyboard: keyboard } }) },
});
const edit = (chatId, messageId, text, keyboard) => ({
  method: 'editMessageText',
  body: { chat_id: chatId, message_id: messageId, text, ...(keyboard && { reply_markup: { inline_keyboard: keyboard } }) },
});
const answer = (callbackQueryId, text, showAlert = false) => ({
  method: 'answerCallbackQuery', // stops the little loading spinner on the button
  body: { callback_query_id: callbackQueryId, ...(text && { text, show_alert: showAlert }) },
});

/** Active links this chat (= this supporter's Telegram) has, with the student's name. */
function linksForChat(chatId) {
  return SupportLink.find({ telegramChatId: String(chatId), status: 'active' }).populate('studentId', 'name').lean();
}

async function linkForChat(chatId, studentId) {
  if (!OBJECT_ID.test(studentId)) return null;
  return SupportLink.findOne({ telegramChatId: String(chatId), studentId, status: 'active' }).populate('studentId', 'name').lean();
}

const studentName = (link) => link.studentId?.name ?? 'your student';
const leftText = (remaining) => `${remaining} left today`;
const limitText = (name) => `You've sent ${BOOST_DAILY_LIMIT} boosts to ${name} today. You can send more tomorrow 🙂`;

/** The menu of ready-made boosts (2 per row) + "write my own" + cancel. */
function presetKeyboard(studentId) {
  const presets = Object.entries(BOOST_PRESETS).map(([key, label]) => ({ text: label, callback_data: `p:${studentId}:${key}` }));
  const rows = [];
  for (let i = 0; i < presets.length; i += 2) rows.push(presets.slice(i, i + 2));
  rows.push([{ text: '✍️ Write my own', callback_data: `w:${studentId}` }]);
  rows.push([{ text: '✖️ Cancel', callback_data: 'x' }]);
  return rows;
}

/** Menu message for one student (or the limit message if they already sent 10 today). */
async function boostMenu(link) {
  const studentId = link.studentId._id.toString();
  const remaining = BOOST_DAILY_LIMIT - (await countSentToday(link.supporterId, studentId));
  if (remaining <= 0) return { text: limitText(studentName(link)), keyboard: null };
  return {
    text: `💪 Send a boost to ${studentName(link)}\nPick one, or write your own. (${leftText(remaining)})`,
    keyboard: presetKeyboard(studentId),
  };
}

/** Sends the boost; returns the text to show ("✅ Sent …" or why it didn't work). */
async function sendBoostFromTelegram(link, { preset = null, text = null }) {
  try {
    const result = await createBoost({
      supporterId: link.supporterId,
      studentId: link.studentId._id.toString(),
      preset,
      text,
      source: 'telegram',
    });
    return {
      ok: true,
      text: `✅ Sent “${result.boost.text}” to ${studentName(link)}. They'll see it in the app. (${leftText(result.remainingToday)})`,
    };
  } catch (error) {
    if (error instanceof AppError && error.statusCode === 429) return { ok: false, text: limitText(studentName(link)) };
    if (error instanceof AppError && error.statusCode === 404) return { ok: false, text: "You're no longer following this student." };
    throw error;
  }
}

/** Clears every "write my own" in progress for this chat. */
function clearDrafts(chatId) {
  return SupportLink.updateMany({ telegramChatId: String(chatId) }, { $unset: { telegramBoostDraftAt: 1 } });
}

// --- button taps ---
async function decideCallback(cb, now) {
  const chatId = cb.message?.chat?.id ?? cb.from?.id;
  const messageId = cb.message?.message_id;
  const data = typeof cb.data === 'string' ? cb.data : '';
  if (!chatId) return [answer(cb.id)];

  if (data === 'x') {
    await clearDrafts(chatId);
    return [answer(cb.id), ...(messageId ? [edit(chatId, messageId, 'Okay, no boost sent.')] : [])];
  }

  const [kind, studentId, presetKey] = data.split(':');
  if (!['b', 'p', 'w'].includes(kind)) return [answer(cb.id, 'This button is no longer used.')];

  const link = await linkForChat(chatId, studentId);
  if (!link) return [answer(cb.id, "You're no longer following this student.", true)];

  if (kind === 'b') {
    // Under a study update → a NEW message with the menu (the update itself stays as it was).
    const menu = await boostMenu(link);
    return [answer(cb.id), send(chatId, menu.text, menu.keyboard)];
  }

  if (kind === 'p') {
    // Object.hasOwn: only the presets themselves — a forged "constructor" or "toString" must not match.
    if (!Object.hasOwn(BOOST_PRESETS, presetKey)) return [answer(cb.id, 'This button is no longer used.')];
    const result = await sendBoostFromTelegram(link, { preset: presetKey });
    return [
      answer(cb.id, result.ok ? 'Sent! 💪' : result.text, !result.ok),
      ...(messageId ? [edit(chatId, messageId, result.text)] : [send(chatId, result.text)]),
    ];
  }

  // kind === 'w': remember that the next text from this chat is a boost for this student
  await clearDrafts(chatId);
  await SupportLink.updateOne({ _id: link._id }, { $set: { telegramBoostDraftAt: now } });
  const prompt = `✍️ Type your message for ${studentName(link)} (max 120 characters).\nSend /cancel to stop.`;
  return [answer(cb.id), ...(messageId ? [edit(chatId, messageId, prompt)] : [send(chatId, prompt)])];
}

// --- text messages ---
async function decideMessage(update, now) {
  const message = update.message;
  const chatId = message?.chat?.id;
  if (!chatId || typeof message.text !== 'string') return [];
  const text = message.text.trim();

  // "/start …" and anything we don't recognise: the existing connect / help replies.
  if (/^\/start(?:@\w+)?(?:\s|$)/.test(text)) return asActions(await replyToUpdate(update));

  if (/^\/cancel(?:@\w+)?$/.test(text)) {
    await clearDrafts(chatId);
    return [send(chatId, 'Okay, cancelled.')];
  }

  const boostCommand = text.match(/^\/boost(?:@\w+)?(?:\s+([\s\S]+))?$/);
  if (boostCommand) return decideBoostCommand(chatId, boostCommand[1]?.trim());

  // Plain text: is a "write my own" waiting? Claim it atomically (so the text is used only once).
  if (!text.startsWith('/')) {
    const draft = await SupportLink.findOne({
      telegramChatId: String(chatId),
      status: 'active',
      telegramBoostDraftAt: { $gt: new Date(now.getTime() - DRAFT_TTL_MS) },
    })
      .sort({ telegramBoostDraftAt: -1 })
      .populate('studentId', 'name')
      .lean();
    if (draft) {
      const parsed = boostTextSchema.safeParse(text);
      if (!parsed.success) return [send(chatId, `${parsed.error.issues[0].message}. Try again, or send /cancel.`)];
      const claimed = await SupportLink.findOneAndUpdate(
        { _id: draft._id, telegramBoostDraftAt: draft.telegramBoostDraftAt },
        { $unset: { telegramBoostDraftAt: 1 } },
      );
      if (claimed) return [send(chatId, (await sendBoostFromTelegram(draft, { text: parsed.data })).text)];
    }
  }

  return asActions(await replyToUpdate(update));
}

async function decideBoostCommand(chatId, text) {
  const links = await linksForChat(chatId);
  if (links.length === 0) {
    return [send(chatId, "You're not getting updates about any student here yet. Open Study Buddy (as a supporter) and tap \"Connect Telegram\".")];
  }

  if (text) {
    if (links.length > 1) return [send(chatId, 'You follow more than one student. Send /boost on its own and pick who it is for.')];
    const parsed = boostTextSchema.safeParse(text);
    if (!parsed.success) return [send(chatId, `${parsed.error.issues[0].message}.`)];
    return [send(chatId, (await sendBoostFromTelegram(links[0], { text: parsed.data })).text)];
  }

  if (links.length === 1) {
    const menu = await boostMenu(links[0]);
    return [send(chatId, menu.text, menu.keyboard)];
  }
  // Several students → pick one first (each button opens that student's menu).
  const keyboard = links.map((link) => [{ text: studentName(link), callback_data: `b:${link.studentId._id.toString()}` }]);
  return [send(chatId, 'Who do you want to send a boost to?', keyboard)];
}

function asActions(reply) {
  return reply ? [send(reply.chatId, reply.text)] : [];
}

/** Decides the Telegram calls for one update (no sending). Exported for tests. */
export async function decideBotActions(update, now = new Date()) {
  // Private chats only: in a group, every member would get the student's updates and could send
  // boosts in the supporter's name.
  const cb = update?.callback_query;
  if (cb) {
    if (isGroupChat(cb.message?.chat)) return [answer(cb.id, 'Please use me in a private chat.', true)];
    return decideCallback(cb, now);
  }
  if (update?.message) {
    if (isGroupChat(update.message.chat)) {
      // Commands only (a group's normal chatter isn't for us) → one short explanation.
      const text = update.message.text;
      return typeof text === 'string' && text.startsWith('/')
        ? [send(update.message.chat.id, '🔒 I only work in a private chat. Open a chat with me directly.')]
        : [];
    }
    return decideMessage(update, now);
  }
  return [];
}

/** Telegram chat types: 'private' (one person) | 'group' | 'supergroup' | 'channel'. */
function isGroupChat(chat) {
  return Boolean(chat?.type) && chat.type !== 'private';
}

/** Webhook entry point: decide, then make the calls one by one (order matters: answer, then edit). */
export async function handleTelegramUpdate(update) {
  const actions = await decideBotActions(update);
  for (const action of actions) await callTelegram(action.method, action.body);
}
