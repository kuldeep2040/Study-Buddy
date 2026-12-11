// A topic the student studied and wants to revise (e.g. "Rotational motion" in Physics).
// Its revisions live in the `revisions` collection (models/Revision.js).
import mongoose from 'mongoose';

export const TOPIC_SOURCES = ['revise', 'session']; // added on the Revise tab / after a session ("What did you cover?")

const topicSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // A COPY of the subject's name (like sessions): renaming or deleting the subject later keeps the topic.
    subject: { type: String, required: true, trim: true, maxlength: 30 },
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 80 },
    // Lower-case copies of subject + name for the "no duplicates" rule (case-insensitive), enforced by
    // the unique index below — so even two taps at the same moment can't create the same topic twice.
    subjectKey: { type: String, required: true },
    nameKey: { type: String, required: true },
    studiedOn: { type: String, required: true }, // IST date 'YYYY-MM-DD' — revision 1 is due the day after
    source: { type: String, enum: TOPIC_SOURCES, required: true },
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', default: null },
    masteredOn: { type: String, default: null }, // IST date the last (4th) revision was done
  },
  { timestamps: true },
);

topicSchema.index({ userId: 1, subjectKey: 1, nameKey: 1 }, { unique: true, name: 'one_topic_name_per_subject' });

export const Topic = mongoose.model('Topic', topicSchema);
