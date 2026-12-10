// A "boost": a short encouraging message from a supporter to a student they follow.
// It is the SUPPORTER's own message (not student data), which is why a supporter may create it
// while staying read-only on everything that belongs to the student.
//
//   supporter sends   → { text, preset?, source, seenAt: null }
//   student sees it   → seenAt set (✕ or ❤️ Thanks)
//   student thanks    → thankedAt set (and the supporter gets a Telegram "thanks")
import mongoose from 'mongoose';

export const BOOST_SOURCES = ['app', 'telegram'];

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
  },
  { timestamps: true },
);

// The student's "new boosts" list: unseen ones, newest first.
boostSchema.index({ studentId: 1, seenAt: 1, createdAt: -1 });
// The daily limit: "how many did this supporter send this student since midnight IST?"
boostSchema.index({ supporterId: 1, studentId: 1, createdAt: -1 });

export const Boost = mongoose.model('Boost', boostSchema);
