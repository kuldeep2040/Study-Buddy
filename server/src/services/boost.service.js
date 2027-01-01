// Boosts: short encouraging messages from a supporter to a student they actively follow.
// Used by the app (supporter route) and by the Telegram bot — both call createBoost().
// The student can reply once to each boost (Thanks / Okay / own words): replyToBoost().
import { Boost } from '../models/Boost.js';
import { SupportLink } from '../models/SupportLink.js';
import { AppError } from '../utils/AppError.js';
import { getIstDayRange } from '../utils/time.js';
import { BOOST_PRESETS, BOOST_DAILY_LIMIT, BOOST_REPLIES } from '../utils/boostPresets.js';
import * as telegram from './telegram.service.js';
import { pushBoostReceived } from './studentPush.service.js';

const UNSEEN_LIST_SIZE = 10;
const REPLIES_SHOWN_MS = 24 * 60 * 60 * 1000; // the supporter's card shows replies of the last day

function inBackground(promise) {
  promise.catch((error) => console.error(`[background] ${error.message}`));
}

/** How many boosts this supporter sent this student since midnight IST. */
export async function countSentToday(supporterId, studentId, now = new Date()) {
  const { start } = getIstDayRange(now);
  return Boost.countDocuments({ supporterId, studentId, createdAt: { $gte: start } });
}

/**
 * Sends a boost. Pass EITHER `preset` (a key from utils/boostPresets.js) OR `text`.
 * Checks the link in the database (only ACTIVE links may send) and the daily limit.
 * → { boost: { id, text, createdAt }, remainingToday }
 */
export async function createBoost({ supporterId, studentId, preset = null, text = null, source }, now = new Date()) {
  const link = await SupportLink.findOne({ studentId, supporterId, status: 'active' }).select('_id').lean();
  // 404 (not 403): an unlinked supporter shouldn't learn whether this student exists.
  if (!link) throw new AppError(404, 'Student not found');

  // Note: two sends at the very same moment could both pass this check (11 instead of 10).
  // That's harmless for a spam limit, so we keep it simple instead of adding a counter document.
  const sentToday = await countSentToday(supporterId, studentId, now);
  if (sentToday >= BOOST_DAILY_LIMIT) {
    throw new AppError(429, `You've sent ${BOOST_DAILY_LIMIT} boosts today. You can send more tomorrow 🙂`);
  }

  // Object.hasOwn: a forged key like "constructor" must not be read from Object's prototype.
  const boostText = preset ? (Object.hasOwn(BOOST_PRESETS, preset) ? BOOST_PRESETS[preset] : null) : text;
  if (!boostText) throw new AppError(400, 'Pick a ready-made boost or write your own');

  const boost = await Boost.create({ studentId, supporterId, linkId: link._id, preset, text: boostText, source });
  // Push notification to the student's phone/laptop (even if the app is closed). In the background:
  // the supporter gets "Sent!" right away, whatever Google/Apple's push service is doing.
  inBackground(pushBoostReceived({ studentId, supporterId, text: boostText }));
  return {
    boost: { id: boost._id.toString(), text: boost.text, createdAt: boost.createdAt },
    remainingToday: BOOST_DAILY_LIMIT - sentToday - 1,
  };
}

// What the student gets to see of a boost (never the raw document).
const toStudentView = (boost) => ({
  id: boost._id.toString(),
  text: boost.text,
  supporterName: boost.supporterId?.name ?? 'A supporter', // supporter account may have been deleted
  createdAt: boost.createdAt,
});

/**
 * The student's boosts that are still waiting to be seen (newest first) + how many in total.
 * latestId = the last boost sent, seen or not: Home shows only that one, and only while it's waiting.
 */
export async function listUnseenBoosts(student) {
  const filter = { studentId: student.id, seenAt: null };
  const [boosts, total, latest] = await Promise.all([
    Boost.find(filter).sort({ createdAt: -1 }).limit(UNSEEN_LIST_SIZE).populate('supporterId', 'name').lean(),
    Boost.countDocuments(filter),
    Boost.findOne({ studentId: student.id }).sort({ createdAt: -1 }).select('_id').lean(),
  ]);
  return { boosts: boosts.map(toStudentView), total, latestId: latest?._id.toString() ?? null };
}

/** Boosts the student already answered or hid (newest first), each with their own reply (or null). */
export async function listEarlierBoosts(student, limit) {
  const boosts = await Boost.find({ studentId: student.id, seenAt: { $ne: null } })
    .sort({ createdAt: -1 })
    .limit(limit + 1) // one extra, only to know whether there are more
    .populate('supporterId', 'name')
    .lean();
  return {
    boosts: boosts.slice(0, limit).map((boost) => ({
      ...toStudentView(boost),
      reply: boost.reply?.text ?? (boost.thankedAt ? BOOST_REPLIES.thanks : null), // thankedAt: before replies existed
    })),
    hasMore: boosts.length > limit,
  };
}

/** ✕ — hide these boosts. Only touches the student's OWN boosts (others are silently ignored). */
export async function markSeen(student, ids, now = new Date()) {
  const result = await Boost.updateMany({ _id: { $in: ids }, studentId: student.id, seenAt: null }, { $set: { seenAt: now } });
  return { updated: result.modifiedCount };
}

/**
 * The student replies to a boost: a quick reply (`quick`: 'thanks' | 'okay') OR their own words
 * (`text`, ≤120). ONCE per boost (owner's choice). It also marks the boost seen, and the supporter
 * gets it on Telegram (if connected and still following) and sees it in the app (their boost card).
 * → { reply: { kind, text, at } }. 409 if this boost already has a reply.
 */
export async function replyToBoost(student, boostId, { quick = null, text = null }, now = new Date()) {
  const boost = await Boost.findOne({ _id: boostId, studentId: student.id }).lean();
  if (!boost) throw new AppError(404, 'Boost not found');
  // Object.hasOwn: a forged key like "constructor" must not be read from Object's prototype.
  const replyText = quick ? (Object.hasOwn(BOOST_REPLIES, quick) ? BOOST_REPLIES[quick] : null) : text;
  if (!replyText) throw new AppError(400, 'Pick a quick reply or write your own');
  const reply = { kind: quick ?? 'text', text: replyText, at: now };

  // "Only if no reply yet" in the filter → a double tap (or two devices) can't send two replies.
  // thankedAt: null too, for boosts thanked before replies existed.
  const updated = await Boost.findOneAndUpdate(
    { _id: boostId, studentId: student.id, reply: null, thankedAt: null },
    { $set: { reply, seenAt: boost.seenAt ?? now, ...(reply.kind === 'thanks' ? { thankedAt: now } : {}) } },
  );
  if (!updated) throw new AppError(409, 'You already replied to this boost');

  inBackground(
    SupportLink.findOne({ studentId: student.id, supporterId: boost.supporterId, status: 'active' })
      .select('telegramChatId')
      .lean()
      .then((link) => telegram.notifyBoostReplied(link, student.name, boost.text, reply)),
  );
  return { reply };
}

/** Old "❤️ Thanks" endpoint = a Thanks reply. Thanking twice is fine (like before): no error. */
export async function thankBoost(student, boostId, now = new Date()) {
  try {
    await replyToBoost(student, boostId, { quick: 'thanks' }, now);
  } catch (error) {
    if (error.statusCode !== 409) throw error;
  }
  return { thanked: true };
}

/**
 * The student's latest replies to THIS supporter's boosts (for the supporter's boost card).
 * Only what the student chose to send back — never whether a boost was seen or hidden.
 * Only the last day: the card is about now, the boosts themselves are kept longer for the student.
 */
export async function listRepliesForSupporter(supporterId, studentId, limit = 5, now = new Date()) {
  const since = new Date(now.getTime() - REPLIES_SHOWN_MS);
  const boosts = await Boost.find({ supporterId, studentId, $or: [{ 'reply.at': { $gte: since } }, { thankedAt: { $gte: since } }] })
    .sort({ updatedAt: -1 })
    .limit(limit)
    .select('text reply thankedAt')
    .lean();
  return boosts.map((boost) => ({
    boostText: boost.text,
    kind: boost.reply?.kind ?? 'thanks',
    text: boost.reply?.text ?? BOOST_REPLIES.thanks,
    at: boost.reply?.at ?? boost.thankedAt,
  }));
}
