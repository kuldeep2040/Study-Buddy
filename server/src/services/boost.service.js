// Boosts: short encouraging messages from a supporter to a student they actively follow.
// Used by the app (supporter route) and, later, by the Telegram bot — both call createBoost().
import { Boost } from '../models/Boost.js';
import { SupportLink } from '../models/SupportLink.js';
import { AppError } from '../utils/AppError.js';
import { getIstDayRange } from '../utils/time.js';
import { BOOST_PRESETS, BOOST_DAILY_LIMIT } from '../utils/boostPresets.js';
import * as telegram from './telegram.service.js';
import { pushBoostReceived } from './studentPush.service.js';

const UNSEEN_LIST_SIZE = 10;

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

/** The student's boosts that are still waiting to be seen (newest first) + how many in total. */
export async function listUnseenBoosts(student) {
  const filter = { studentId: student.id, seenAt: null };
  const [boosts, total] = await Promise.all([
    Boost.find(filter).sort({ createdAt: -1 }).limit(UNSEEN_LIST_SIZE).populate('supporterId', 'name').lean(),
    Boost.countDocuments(filter),
  ]);
  return {
    boosts: boosts.map((b) => ({
      id: b._id.toString(),
      text: b.text,
      supporterName: b.supporterId?.name ?? 'A supporter', // supporter account may have been deleted
      createdAt: b.createdAt,
    })),
    total,
  };
}

/** ✕ — hide these boosts. Only touches the student's OWN boosts (others are silently ignored). */
export async function markSeen(student, ids, now = new Date()) {
  const result = await Boost.updateMany({ _id: { $in: ids }, studentId: student.id, seenAt: null }, { $set: { seenAt: now } });
  return { updated: result.modifiedCount };
}

/**
 * ❤️ Thanks — marks the boost seen + thanked, and tells the supporter on Telegram (if connected
 * and still following). Thanking twice is fine: the second time nothing happens.
 */
export async function thankBoost(student, boostId, now = new Date()) {
  const boost = await Boost.findOne({ _id: boostId, studentId: student.id }).lean();
  if (!boost) throw new AppError(404, 'Boost not found');
  if (boost.thankedAt) return { thanked: true };

  // "Only if not thanked yet" in the filter → a double tap can't send two Telegram messages.
  const updated = await Boost.findOneAndUpdate(
    { _id: boostId, studentId: student.id, thankedAt: null },
    { $set: { thankedAt: now, seenAt: boost.seenAt ?? now } },
  );
  if (updated) {
    inBackground(
      SupportLink.findOne({ studentId: student.id, supporterId: boost.supporterId, status: 'active' })
        .select('telegramChatId')
        .lean()
        .then((link) => telegram.notifyBoostThanked(link, student.name, boost.text)),
    );
  }
  return { thanked: true };
}
