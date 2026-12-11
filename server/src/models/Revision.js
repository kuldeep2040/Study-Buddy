// One scheduled revision of a topic (step 1–4 = 1, 3, 7, 21 days, see utils/revisionSchedule.js).
//
// Only the NEXT revision of a topic exists while it's waiting: when step N is done, step N+1 is
// created, due a set number of days after the day N was ACTUALLY done (so a late revision moves the
// later ones too). Done revisions are kept, so the student and supporters see the whole record.
import mongoose from 'mongoose';

const revisionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    topicId: { type: mongoose.Schema.Types.ObjectId, ref: 'Topic', required: true },
    step: { type: Number, required: true, min: 1, max: 4 },
    dueDate: { type: String, required: true }, // IST date 'YYYY-MM-DD'
    doneOn: { type: String, default: null }, // IST date it was done (null = still to do)
    doneAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// One revision per step per topic: a double tap on "done" can't schedule the next one twice.
revisionSchema.index({ topicId: 1, step: 1 }, { unique: true });
// "Revise today": the student's revisions not done yet, by due date.
revisionSchema.index({ userId: 1, doneOn: 1, dueDate: 1 });

export const Revision = mongoose.model('Revision', revisionSchema);
