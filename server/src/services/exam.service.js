// The student's exams (several since 2026-12-14). Ownership: every query includes userId, and an
// exam that isn't this student's is a 404 (never "forbidden"), so ids of others' exams reveal nothing.
import { Exam, MAX_EXAMS } from '../models/Exam.js';
import { AppError } from '../utils/AppError.js';
import { daysBetween, toIstDateString } from '../utils/time.js';

const pastDateError = () =>
  new AppError(400, "The exam date can't be in the past", [{ field: 'date', message: "The exam date can't be in the past" }]);

/** What the browser receives. daysLeft: 0 = today, negative = it's over. */
function toExamView(exam, today) {
  return { id: exam._id.toString(), name: exam.name, date: exam.date, daysLeft: daysBetween(today, exam.date), createdAt: exam.createdAt };
}

/** Upcoming first (soonest first, today's exam counts as upcoming), then past ones (most recent first). */
function sortForList(exams, today) {
  const upcoming = exams.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const past = exams.filter((e) => e.date < today).sort((a, b) => b.date.localeCompare(a.date));
  return [...upcoming, ...past];
}

export async function listExams(userId, now = new Date()) {
  const today = toIstDateString(now);
  const exams = await Exam.find({ userId }).lean();
  return sortForList(exams, today).map((exam) => toExamView(exam, today));
}

/**
 * The exam the countdown is about: the next upcoming one, or (if they're all over) the most recent
 * one, so Home can say "Exam date passed · set the next one". null when there are none.
 */
export async function getHeadlineExam(userId, now = new Date()) {
  const today = toIstDateString(now);
  const next = await Exam.findOne({ userId, date: { $gte: today } }).sort({ date: 1 }).lean();
  const exam = next ?? (await Exam.findOne({ userId }).sort({ date: -1 }).lean());
  return exam ? toExamView(exam, today) : null;
}

export async function addExam(userId, { name, date }) {
  if (date < toIstDateString()) throw pastDateError();
  if ((await Exam.countDocuments({ userId })) >= MAX_EXAMS) {
    throw new AppError(409, `You can have up to ${MAX_EXAMS} exams. Delete an old one first.`);
  }
  if (await Exam.exists({ userId, date, name: new RegExp(`^${escapeRegExp(name)}$`, 'i') })) {
    throw new AppError(409, 'That exam is already in your list');
  }
  const exam = await Exam.create({ userId, name, date });
  return toExamView(exam, toIstDateString());
}

export async function updateExam(userId, examId, changes) {
  const exam = await Exam.findOne({ _id: examId, userId });
  if (!exam) throw new AppError(404, 'Exam not found');
  // A NEW date can't be in the past (renaming a finished exam keeps its old date, that's fine).
  if (changes.date && changes.date !== exam.date && changes.date < toIstDateString()) throw pastDateError();
  exam.set(changes);
  await exam.save();
  return toExamView(exam, toIstDateString());
}

/**
 * Past exams can always be deleted. The LAST upcoming one can't: the countdown (and onboarding's
 * "what are you preparing for?") needs one. Edit it, or add the next exam first.
 */
export async function deleteExam(userId, examId) {
  const today = toIstDateString();
  const exam = await Exam.findOne({ _id: examId, userId }).lean();
  if (!exam) throw new AppError(404, 'Exam not found');
  if (exam.date >= today && (await Exam.countDocuments({ userId, date: { $gte: today } })) === 1) {
    throw new AppError(409, "This is your only upcoming exam. Add your next exam first, or change this one's date.");
  }
  await Exam.deleteOne({ _id: exam._id, userId });
}

/**
 * Old API (onboarding, PATCH /settings { examName, examDate }): edit the NEXT upcoming exam, or create
 * the first one. So going back and forth in onboarding never makes duplicates.
 */
export async function setNextExam(userId, { name, date }) {
  if (date && date < toIstDateString()) throw pastDateError();
  const next = await Exam.findOne({ userId, date: { $gte: toIstDateString() } }).sort({ date: 1 });
  if (next) {
    if (name !== undefined) next.name = name;
    if (date !== undefined) next.date = date;
    await next.save();
    return;
  }
  if (!name || !date) throw new AppError(400, 'Please add both the exam name and date');
  await addExam(userId, { name, date });
}

/** For a linked supporter (read-only): names and dates only. */
export async function listExamsForSupporter(studentId, now = new Date()) {
  return (await listExams(studentId, now)).map(({ name, date }) => ({ name, date }));
}

/** "JEE (Main)" must match literally, not as a pattern. */
function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
