// One exam the student is preparing for (owner, 2026-12-14: several exams, e.g. JEE Main, boards,
// JEE Advanced). Before that there was ONE exam in Settings.examName/examDate; config/db.js copies
// it into this collection once (migrateSingleExam).
import mongoose from 'mongoose';

export const MAX_EXAMS = 20;

const examSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 60 },
    // An IST calendar day 'YYYY-MM-DD' (not an instant), like every "day" in the app.
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    // createdAt (from timestamps) = when it was added: the countdown bar runs from there to exam day.
  },
  { timestamps: true },
);

// "My exams by date" (the list, the next exam, the supporter's view).
examSchema.index({ userId: 1, date: 1 });

export const Exam = mongoose.model('Exam', examSchema);
