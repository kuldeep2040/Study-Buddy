// One mock test the student took (owner, 2026-12-14). Always a total score; optionally marks per
// subject (then the total is their sum), which exam it was practice for, mistake counts and a
// rank / percentile. Supporters see these read-only and get a Telegram message when one is added.
import mongoose from 'mongoose';

export const MAX_MOCK_TESTS = 300;
export const MAX_TEST_SUBJECTS = 10;

const subjectScoreSchema = new mongoose.Schema(
  {
    // A snapshot of the subject's name (like Session.subject): renaming a subject later doesn't change old tests.
    subject: { type: String, required: true, trim: true, maxlength: 30 },
    score: { type: Number, required: true },
    maxScore: { type: Number, required: true, min: 0.01 },
  },
  { _id: false },
);

const mockTestSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 60 },
    // The IST day the test was taken, 'YYYY-MM-DD' (never in the future).
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },

    // Which exam it was practice for (optional). examName is a copy, so the test still shows a name
    // if that exam is deleted later. While the exam exists, its CURRENT name is shown.
    examId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', default: null },
    examName: { type: String, default: null, maxlength: 60 },

    // Total marks. Can be below 0: exams like JEE take marks off for wrong answers.
    // When `subjects` is filled in, these two are always the sum of the subjects (set by the service).
    score: { type: Number, required: true },
    maxScore: { type: Number, required: true, min: 0.01 },
    subjects: { type: [subjectScoreSchema], default: [] },

    // Mistake analysis (each optional): how many answers were wrong, how many of those were silly
    // mistakes (knew it, still got it wrong), and how many questions were left out.
    mistakes: {
      wrong: { type: Number, default: null, min: 0 },
      silly: { type: Number, default: null, min: 0 },
      notAttempted: { type: Number, default: null, min: 0 },
    },

    rank: { type: Number, default: null, min: 1 },
    percentile: { type: Number, default: null, min: 0, max: 100 },
  },
  { timestamps: true },
);

// "My tests, newest first" (the list, the graph, the supporter's view).
mockTestSchema.index({ userId: 1, date: -1, createdAt: -1 });

export const MockTest = mongoose.model('MockTest', mockTestSchema);
