// The student's subjects: built-in ones from their exams (locked) + their own (Settings.subjects).
// The list itself is built in subjectList.service.js; here are the changes to OWN subjects. An own
// subject is also a syllabus section, so renaming / deleting one changes its own chapters too.
import mongoose from 'mongoose';
import { SyllabusChapter } from '../models/SyllabusChapter.js';
import { AppError } from '../utils/AppError.js';
import { SYLLABUSES } from '../content/syllabus.js';
import { MAX_OWN_SUBJECTS, builtinFor, keyOf, loadSubjects, nameInList } from './subjectList.service.js';

const taken = (name, from) =>
  new AppError(409, from ? `"${name}" is already in your subjects (from ${from})` : `You already have a subject called "${name}"`);

/** How many of the student's own chapters each subject has: Map subjectKey → count. */
async function ownChapterCounts(userId) {
  const rows = await SyllabusChapter.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(String(userId)), kind: 'custom' } },
    { $group: { _id: '$subjectKey', count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((row) => [row._id, row.count]));
}

/**
 * → { subjects: [{ id, name, builtIn, from, unit, chapters }], syllabuses: [{ key, label }] }
 * `chapters` = the student's own chapters in it (asked about before a delete).
 */
export async function listSubjects(userId) {
  const [{ list, keys }, counts] = await Promise.all([loadSubjects(userId), ownChapterCounts(userId)]);
  return {
    subjects: list.map((subject) => ({ ...subject, chapters: counts.get(keyOf(subject.name)) ?? 0 })),
    syllabuses: keys.map((key) => ({ key, label: SYLLABUSES[key].label })),
  };
}

/** Finds one of the student's subjects by name (any capitals, "Maths" = "Mathematics" for JEE). → its name or null. */
export async function findSubjectName(userId, name) {
  return nameInList(await loadSubjects(userId), name);
}

/** Refuses a name that is already a subject (or means a built-in one). */
function assertFree(context, name, exceptId = null) {
  const builtin = builtinFor(name, context.builtins);
  if (builtin) throw taken(builtin.subject, context.list.find((s) => s.name === builtin.subject)?.from);
  if (context.own.some((s) => s._id.toString() !== exceptId && keyOf(s.name) === keyOf(name))) throw taken(name.trim());
}

/**
 * Adds an own subject if it isn't one yet (used by "Add a chapter" under a new subject, so the
 * syllabus and the subject list stay the same). → the subject's name as stored.
 */
export async function ensureOwnSubject(userId, name) {
  const context = await loadSubjects(userId);
  const existing = nameInList(context, name);
  if (existing) return existing;
  if (context.own.length >= MAX_OWN_SUBJECTS) throw new AppError(400, `You can have at most ${MAX_OWN_SUBJECTS} subjects of your own`);
  context.settings.subjects.push({ name: name.trim() });
  await context.settings.save();
  return name.trim();
}

export async function addSubject(userId, name) {
  const context = await loadSubjects(userId);
  assertFree(context, name);
  if (context.own.length >= MAX_OWN_SUBJECTS) throw new AppError(400, `You can have at most ${MAX_OWN_SUBJECTS} subjects of your own`);
  context.settings.subjects.push({ name });
  await context.settings.save();
  return listSubjects(userId);
}

function findOwnOr404(context, subjectId) {
  const subject = context.own.find((s) => s._id.toString() === subjectId);
  if (!subject) throw new AppError(404, 'Subject not found');
  return subject;
}

export async function renameSubject(userId, subjectId, name) {
  const context = await loadSubjects(userId);
  const subject = findOwnOr404(context, subjectId);
  assertFree(context, name, subjectId);

  const oldKey = keyOf(subject.name);
  // Past sessions and revision topics keep the old name (they store a copy): that's history.
  context.settings.subjects.id(subject._id).name = name;
  const at = context.settings.subjectOrder.indexOf(oldKey);
  if (at !== -1) context.settings.subjectOrder.set(at, keyOf(name)); // keeps its place in the order
  await context.settings.save();
  try {
    // Its syllabus section follows: the student's own chapters move to the new name.
    await SyllabusChapter.updateMany({ userId, kind: 'custom', subjectKey: oldKey }, { $set: { subject: name.trim(), subjectKey: keyOf(name) } });
  } catch (error) {
    if (error.code === 11000) throw new AppError(409, 'Some chapters of this subject already exist under that name');
    throw error;
  }
  return listSubjects(userId);
}

/**
 * The student's own order of their subjects (Edit → ↑ ↓ on Home). `names` = every subject in the
 * new order; names that aren't subjects are ignored. Built-in ones can be moved too.
 */
export async function saveSubjectOrder(userId, names) {
  const context = await loadSubjects(userId);
  const known = new Set(context.list.map((s) => keyOf(s.name)));
  context.settings.subjectOrder = [...new Set(names.map(keyOf))].filter((key) => known.has(key));
  await context.settings.save();
  return listSubjects(userId);
}

/** Deletes an own subject AND its own chapters in the syllabus (the app asks first, with the count). */
export async function deleteSubject(userId, subjectId) {
  const context = await loadSubjects(userId);
  const subject = findOwnOr404(context, subjectId);
  if (context.list.length === 1) throw new AppError(400, 'Keep at least one subject so you can start studying');

  const key = keyOf(subject.name);
  context.settings.subjects.id(subject._id).deleteOne();
  await context.settings.save();
  await SyllabusChapter.deleteMany({ userId, kind: 'custom', subjectKey: key });
  return listSubjects(userId);
}
