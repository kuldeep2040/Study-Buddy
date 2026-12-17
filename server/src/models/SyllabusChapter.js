// The student's syllabus tracker (owner, 2026-12-17). Two kinds of rows:
// - 'builtin': the student's status (and "hidden") for a chapter of the built-in JEE/NEET list
//   (content/syllabus.js). A row only exists once the student changed something.
// - 'custom': a chapter the student added themselves (any exam), with its own subject + name.
import mongoose from 'mongoose';

// One tap moves to the next one (the client decides the order; the server only checks the value).
export const CHAPTER_STATUSES = ['not-done', 'in-progress', 'done', 'needs-revision'];
export const CHAPTER_KINDS = ['builtin', 'custom'];
export const MAX_CUSTOM_CHAPTERS = 500;

const syllabusChapterSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    kind: { type: String, enum: CHAPTER_KINDS, required: true },
    // builtin only: the id from content/syllabus.js (e.g. 'phy-kinematics').
    builtinId: { type: String, default: null },
    // custom only: the subject (section) and name. Lower-case keys enforce "no duplicates"
    // case-insensitively through the unique index below (even for two taps at the same moment).
    subject: { type: String, trim: true, maxlength: 30, default: null },
    name: { type: String, trim: true, maxlength: 80, default: null },
    subjectKey: { type: String, default: null },
    nameKey: { type: String, default: null },
    status: { type: String, enum: CHAPTER_STATUSES, default: 'not-done' },
    statusChangedAt: { type: Date, default: null },
    // builtin only: "I won't study this one" (not shown to supporters, not counted in progress).
    hidden: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// One row per built-in chapter per student (upserts can't make two).
syllabusChapterSchema.index(
  { userId: 1, builtinId: 1 },
  { unique: true, name: 'one_row_per_builtin_chapter', partialFilterExpression: { kind: 'builtin' } },
);
// A student's own chapter names are unique within a subject.
syllabusChapterSchema.index(
  { userId: 1, subjectKey: 1, nameKey: 1 },
  { unique: true, name: 'one_custom_chapter_name_per_subject', partialFilterExpression: { kind: 'custom' } },
);

export const SyllabusChapter = mongoose.model('SyllabusChapter', syllabusChapterSchema);
