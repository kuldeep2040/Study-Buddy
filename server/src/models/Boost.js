// A "boost": a short encouraging message from a supporter to a student they follow.
// It is the SUPPORTER's own message (not student data), which is why a supporter may create it
// while staying read-only on everything that belongs to the student.
//
//   supporter sends   → { text, preset?, source, seenAt: null }
//   student sees it   → seenAt set (✕ or ❤️ Thanks)
//   student replies   → reply set: ❤️ Thanks / 👍 Okay / their own words (ONCE per boost; the supporter
//                       sees it in the app and gets it on Telegram). thankedAt = the older "Thanks only"
//                       field, still set for a Thanks so old data and old app tabs keep working.
import mongoose from 'mongoose';

export const BOOST_SOURCES = ['app', 'telegram'];
export const REPLY_KINDS = ['thanks', 'okay', 'text'];

const replySchema = new mongoose.Schema(
  {
    kind: { type: String, enum: REPLY_KINDS, required: true },
    text: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 }, // what the supporter sees
    at: { type: Date, required: true },
  },
  { _id: false },
);

const boostSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    supporterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    linkId: { type: mongoose.Schema.Types.ObjectId, ref: 'SupportLink', required: true },
    preset: { type: String, default: null }, // key from utils/boostPresets.js, or null = written by the supporter
    text: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 }, // what the student sees
    source: { type: String, enum: BOOST_SOURCES, required: true },
    seenAt: { type: Date, default: null },
    thankedAt: { type: Date, default: null },
    reply: { type: replySchema, default: null },
  },
  { timestamps: true },
);

// The student's "new boosts" list: unseen ones, newest first.
boostSchema.index({ studentId: 1, seenAt: 1, createdAt: -1 });
// Everything a student received, newest first: the "earlier boosts" list and "which one was sent last?"
boostSchema.index({ studentId: 1, createdAt: -1 });
// The daily limit: "how many did this supporter send this student since midnight IST?"
boostSchema.index({ supporterId: 1, studentId: 1, createdAt: -1 });

// Auto-cleanup (TTL): MongoDB deletes a boost 30 days after the student saw it (✕ or a reply). Until
// then it's in their list of earlier boosts, under the bell (owner, 2027-01-01; it was 1 day before). Unseen boosts (seenAt: null) are never deleted, so none get lost.
// Must stay ≥ 1 day: seenAt ≥ createdAt, so +24h is always after the IST day it was sent on has
// ended — deleting earlier would lower "sent today" and let a supporter get past the daily limit.
// (Changing this number? MongoDB needs the old index dropped first; syncIndexes() at startup does that.)
export const SEEN_BOOST_TTL_SECONDS = 30 * 24 * 60 * 60;
boostSchema.index({ seenAt: 1 }, { expireAfterSeconds: SEEN_BOOST_TTL_SECONDS });

export const Boost = mongoose.model('Boost', boostSchema);
