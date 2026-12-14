// The student's mock tests. Ownership: every query includes userId, and a test that isn't this
// student's is a 404 (never "forbidden"). Supporters read the same list through
// GET /supporter/students/:studentId/mock-tests (requireLinkedStudent checks the link first).
import { MockTest, MAX_MOCK_TESTS } from '../models/MockTest.js';
import { Exam } from '../models/Exam.js';
import { MAX_MARKS } from '../validators/mockTest.schemas.js';
import { AppError } from '../utils/AppError.js';
import { addDays, toIstDateString } from '../utils/time.js';
import * as telegram from './telegram.service.js';

/**
 * Telegram only for tests taken in the last few days (today, yesterday, the day before). A student
 * typing in ten old tests from last month shouldn't send his supporters ten messages.
 */
export const TELEGRAM_RECENT_DAYS = 2;

const fieldError = (field, message) => new AppError(400, message, [{ field, message }]);

function inBackground(promise) {
  promise.catch((error) => console.error(`[background] ${error.message}`));
}

const roundMarks = (value) => Math.round(value * 100) / 100;
/** 182 / 300 → 60.7 (one decimal). */
export const percentOf = (score, maxScore) => Math.round((score / maxScore) * 1000) / 10;

const NO_MISTAKES = { wrong: null, silly: null, notAttempted: null };

/** What the browser receives (student and supporter alike). */
function toTestView(test, examNames = new Map()) {
  const examId = test.examId ? test.examId.toString() : null;
  const mistakes = { ...NO_MISTAKES, ...test.mistakes };
  const hasMistakes = Object.values(mistakes).some((value) => value !== null && value !== undefined);
  return {
    id: test._id.toString(),
    name: test.name,
    date: test.date,
    examId,
    // The exam's CURRENT name while it exists; the saved copy once it's deleted.
    examName: examId ? (examNames.get(examId) ?? test.examName ?? null) : null,
    score: test.score,
    maxScore: test.maxScore,
    percent: percentOf(test.score, test.maxScore),
    subjects: (test.subjects ?? []).map(({ subject, score, maxScore }) => ({ subject, score, maxScore, percent: percentOf(score, maxScore) })),
    mistakes: hasMistakes ? { wrong: mistakes.wrong ?? null, silly: mistakes.silly ?? null, notAttempted: mistakes.notAttempted ?? null } : null,
    rank: test.rank ?? null,
    percentile: test.percentile ?? null,
    createdAt: test.createdAt,
  };
}

async function examNamesOf(userId) {
  const exams = await Exam.find({ userId }).select('name').lean();
  return new Map(exams.map((exam) => [exam._id.toString(), exam.name]));
}

/**
 * Checks a whole test (a new one, or a saved one with an edit merged in) and fills in the totals.
 * With subject marks, the total is ALWAYS their sum (whatever total was sent). Throws a 400 on the
 * first problem, pointing at the field so the form can show it in the right place.
 */
function settleScores(test) {
  const subjects = test.subjects ?? [];
  if (subjects.length > 0) {
    subjects.forEach((item, index) => {
      if (item.score > item.maxScore) throw fieldError(`subjects.${index}.score`, `${item.subject}: the marks can't be more than the maximum`);
      if (item.score < -item.maxScore) throw fieldError(`subjects.${index}.score`, `${item.subject}: the marks look too low`);
    });
    test.score = roundMarks(subjects.reduce((total, item) => total + item.score, 0));
    test.maxScore = roundMarks(subjects.reduce((total, item) => total + item.maxScore, 0));
    if (test.maxScore > MAX_MARKS) throw fieldError('subjects', `Together the subjects' maximum marks can be at most ${MAX_MARKS}`);
  } else {
    if (test.score === undefined || test.score === null) throw fieldError('score', 'Please enter the marks');
    if (test.maxScore === undefined || test.maxScore === null) throw fieldError('maxScore', 'Please enter the maximum marks');
    if (test.score > test.maxScore) throw fieldError('score', "The marks can't be more than the maximum marks");
    // Negative marking can push a total below 0, but never below minus the maximum.
    if (test.score < -test.maxScore) throw fieldError('score', 'The marks look too low');
  }

  const { wrong, silly } = test.mistakes ?? {};
  if (wrong !== null && wrong !== undefined && silly !== null && silly !== undefined && silly > wrong) {
    throw fieldError('mistakes.silly', "Silly mistakes are part of your wrong answers, so there can't be more of them");
  }
}

function checkDateNotFuture(date) {
  if (date > toIstDateString()) throw fieldError('date', "The test date can't be in the future");
}

/** The exam must be one of THIS student's exams. Returns its name (null = no exam). */
async function resolveExam(userId, examId) {
  if (!examId) return null;
  const exam = await Exam.findOne({ _id: examId, userId }).select('name').lean();
  if (!exam) throw fieldError('examId', "That exam isn't in your list");
  return exam.name;
}

/** Same name on the same day = almost certainly a double tap or a re-entry. */
async function checkNotDuplicate(userId, { name, date }, exceptId = null) {
  const duplicate = await MockTest.exists({
    userId,
    date,
    name: new RegExp(`^${escapeRegExp(name)}$`, 'i'),
    ...(exceptId ? { _id: { $ne: exceptId } } : {}),
  });
  if (duplicate) throw new AppError(409, `You already added “${name}” on that day`);
}

export async function listMockTests(userId) {
  const [tests, examNames] = await Promise.all([
    MockTest.find({ userId }).sort({ date: -1, createdAt: -1 }).lean(),
    examNamesOf(userId),
  ]);
  return tests.map((test) => toTestView(test, examNames));
}

/** student = { id, name } (for the Telegram message). */
export async function addMockTest(student, fields) {
  const userId = student.id;
  checkDateNotFuture(fields.date);
  if ((await MockTest.countDocuments({ userId })) >= MAX_MOCK_TESTS) {
    throw new AppError(409, `You can keep up to ${MAX_MOCK_TESTS} mock tests. Delete an old one first.`);
  }
  const test = {
    ...fields,
    subjects: fields.subjects ?? [],
    mistakes: { ...NO_MISTAKES, ...fields.mistakes },
    examId: fields.examId ?? null,
    rank: fields.rank ?? null,
    percentile: fields.percentile ?? null,
  };
  settleScores(test);
  test.examName = await resolveExam(userId, test.examId);
  await checkNotDuplicate(userId, test);

  const saved = await MockTest.create({ ...test, userId });
  const view = toTestView(saved, new Map(test.examId ? [[test.examId, test.examName]] : []));
  inBackground(tellSupporters(student, saved, view));
  return view;
}

export async function updateMockTest(userId, testId, changes) {
  const test = await MockTest.findOne({ _id: testId, userId });
  if (!test) throw new AppError(404, 'Mock test not found');

  if (changes.date !== undefined && changes.date !== test.date) checkDateNotFuture(changes.date);
  const merged = { ...test.toObject(), ...changes };
  if ('subjects' in changes) merged.subjects = changes.subjects ?? [];
  if ('mistakes' in changes) merged.mistakes = { ...NO_MISTAKES, ...changes.mistakes };
  settleScores(merged);

  // Only a CHANGED exam is checked (a test can keep pointing at an exam that was deleted since).
  if ('examId' in changes && (changes.examId ?? null) !== (test.examId?.toString() ?? null)) {
    merged.examId = changes.examId ?? null;
    merged.examName = await resolveExam(userId, merged.examId);
  }
  if (merged.name !== test.name || merged.date !== test.date) await checkNotDuplicate(userId, merged, test._id);

  test.set({
    name: merged.name,
    date: merged.date,
    examId: merged.examId ?? null,
    examName: merged.examName ?? null,
    score: merged.score,
    maxScore: merged.maxScore,
    subjects: merged.subjects ?? [],
    mistakes: merged.mistakes ?? NO_MISTAKES,
    rank: merged.rank ?? null,
    percentile: merged.percentile ?? null,
  });
  await test.save();
  return toTestView(test, await examNamesOf(userId));
}

export async function deleteMockTest(userId, testId) {
  const { deletedCount } = await MockTest.deleteOne({ _id: testId, userId });
  if (deletedCount === 0) throw new AppError(404, 'Mock test not found');
}

/**
 * Telegram to the student's supporters when a RECENT test is added (never for edits).
 * "Up from X%" compares with the test just before it (same exam, if one was picked), and only when
 * this is the newest test: a back-filled older test has nothing sensible to compare with.
 */
async function tellSupporters(student, saved, view) {
  if (saved.date < addDays(toIstDateString(), -TELEGRAM_RECENT_DAYS)) return;
  const scope = { userId: saved.userId, _id: { $ne: saved._id }, ...(saved.examId ? { examId: saved.examId } : {}) };
  const newerExists = await MockTest.exists({ ...scope, date: { $gt: saved.date } });
  const previous = newerExists
    ? null
    : await MockTest.findOne({ ...scope, $or: [{ date: { $lt: saved.date } }, { date: saved.date, createdAt: { $lt: saved.createdAt } }] })
        .sort({ date: -1, createdAt: -1 })
        .select('score maxScore')
        .lean();
  await telegram.notifyMockTestAdded(student, view, previous ? percentOf(previous.score, previous.maxScore) : null);
}

/** "JEE (Main) Mock" must match literally, not as a pattern. */
function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
