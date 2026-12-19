// The syllabus tracker: built-in JEE/NEET chapters and DSA questions (switched on by the student's exam names) plus
// the student's own chapters, each with a status. Ownership: every query includes userId; a chapter
// that isn't this student's (or a built-in one their exams don't switch on) is a 404.
import { SyllabusChapter, MAX_CUSTOM_CHAPTERS } from '../models/SyllabusChapter.js';
import { BUILTIN_CHAPTERS, SYLLABUSES } from '../content/syllabus.js';
import { AppError } from '../utils/AppError.js';
import { builtinFor, groupFor, loadSubjects } from './subjectList.service.js';
import { ensureOwnSubject } from './subject.service.js';

const OBJECT_ID = /^[a-f\d]{24}$/i;
const notFound = () => new AppError(404, 'Chapter not found');
const keyOf = (text) => text.trim().toLowerCase();
const duplicate = (subject, name) =>
  new AppError(409, `"${name}" is already in ${subject}`, [{ field: 'name', message: 'That chapter is already in this subject' }]);

function emptyCounts() {
  return { total: 0, notDone: 0, inProgress: 0, done: 0, needsRevision: 0, hidden: 0 };
}

const COUNT_FIELD = { 'not-done': 'notDone', 'in-progress': 'inProgress', done: 'done', 'needs-revision': 'needsRevision' };

function addToCounts(counts, chapter) {
  if (chapter.hidden) {
    counts.hidden += 1;
    return;
  }
  counts.total += 1;
  counts[COUNT_FIELD[chapter.status]] += 1;
}

/** What the browser gets for one chapter. Built-in ids are the list's ids, custom ones Mongo ids. */
function builtinView(chapter, row) {
  return {
    id: chapter.id,
    kind: 'builtin',
    subject: chapter.subject,
    group: chapter.group,
    name: chapter.name,
    status: row?.status ?? 'not-done',
    hidden: row?.hidden ?? false,
  };
}

function customView(row) {
  return { id: row._id.toString(), kind: 'custom', subject: row.subject, group: null, name: row.name, status: row.status, hidden: false };
}

/**
 * The whole syllabus, grouped by subject: built-in subjects first (in list order), then the
 * student's own subjects (same list as the study picker, so a new subject shows here at once, even
 * with no chapters yet), then any older section that only has chapters. A student's own chapter
 * under a built-in subject's name (any capitals) joins that section, after its built-in ones.
 * Linked supporters get exactly this too, hidden chapters included (owner, 2026-12-17); hidden
 * chapters never count in the progress numbers.
 */
export async function getSyllabus(userId) {
  const context = await loadSubjects(userId);
  const { keys, builtins, own, ownUnit } = context;
  const rows = await SyllabusChapter.find({ userId }).sort({ createdAt: 1 }).lean();
  const builtinRows = new Map(rows.filter((r) => r.kind === 'builtin').map((r) => [r.builtinId, r]));

  const sections = new Map(); // subjectKey → section
  for (const { subject, unit, chapters } of builtins) {
    sections.set(keyOf(subject), {
      subject,
      builtIn: true,
      unit,
      chapters: chapters.map((chapter) => builtinView(chapter, builtinRows.get(chapter.id))),
    });
  }
  for (const subject of own) {
    if (!sections.has(keyOf(subject.name))) sections.set(keyOf(subject.name), { subject: subject.name, builtIn: false, unit: ownUnit, chapters: [] });
  }
  for (const row of rows.filter((r) => r.kind === 'custom')) {
    if (!sections.has(row.subjectKey)) sections.set(row.subjectKey, { subject: row.subject, builtIn: false, unit: ownUnit, chapters: [] });
    sections.get(row.subjectKey).chapters.push(customView(row));
  }

  const totals = emptyCounts();
  const list = [...sections.values()].map((section) => {
    const counts = emptyCounts();
    for (const chapter of section.chapters) {
      addToCounts(counts, chapter);
      addToCounts(totals, chapter);
    }
    return { ...section, counts, group: groupFor(context, section).label };
  });
  // Exam groups (JEE Main, DSA Interview…, then "Your subjects"); inside a group, the student's
  // own order of subjects (Edit on Home), the same order as the study picker.
  const rank = (section) => groupFor(context, section).rank;
  list.sort((a, b) => rank(a) - rank(b) || context.position(a.subject) - context.position(b.subject));

  return {
    syllabuses: keys.map((key) => ({ key, label: SYLLABUSES[key].label })),
    sections: list,
    totals,
  };
}

/** The built-in chapter with this id, but only if the student's exams switch its list on. */
async function findActiveBuiltin(userId, chapterId) {
  const chapter = BUILTIN_CHAPTERS.get(chapterId);
  if (!chapter) return null;
  const { builtins } = await loadSubjects(userId);
  return builtins.some((section) => section.subject === chapter.subject) ? chapter : null;
}

/**
 * Where a new chapter goes: under a built-in subject's own spelling when it means that subject
 * ("maths" → "Mathematics" for a JEE student; refuses a name that is already a built-in chapter
 * there), else under the student's own subject, which is created first if it's new (so it's in
 * the study picker too: subjects and syllabus go hand in hand).
 */
async function placeCustomChapter(userId, subject, name) {
  const section = builtinFor(subject, (await loadSubjects(userId)).builtins);
  if (!section) return ensureOwnSubject(userId, subject);
  if (section.chapters.some((chapter) => keyOf(chapter.name) === keyOf(name))) throw duplicate(section.subject, name.trim());
  return section.subject;
}

export async function addCustomChapter(userId, { subject, name }) {
  if ((await SyllabusChapter.countDocuments({ userId, kind: 'custom' })) >= MAX_CUSTOM_CHAPTERS) {
    throw new AppError(409, `You can add up to ${MAX_CUSTOM_CHAPTERS} chapters. Delete some old ones first.`);
  }
  const finalSubject = await placeCustomChapter(userId, subject, name);
  try {
    await SyllabusChapter.create({
      userId,
      kind: 'custom',
      subject: finalSubject,
      name,
      subjectKey: keyOf(finalSubject),
      nameKey: keyOf(name),
    });
  } catch (error) {
    if (error.code === 11000) throw duplicate(finalSubject, name.trim());
    throw error;
  }
  return getSyllabus(userId);
}

/**
 * Change one chapter: { status } for any chapter, { hidden } for built-in ones, { name } for the
 * student's own. Answers with that chapter's fresh view.
 */
export async function updateChapter(userId, chapterId, changes) {
  if (OBJECT_ID.test(chapterId)) return updateCustomChapter(userId, chapterId, changes);

  const chapter = await findActiveBuiltin(userId, chapterId);
  if (!chapter) throw notFound();
  if (changes.name !== undefined) throw new AppError(400, "Built-in chapters can't be renamed. Add your own chapter instead.");
  const set = {};
  if (changes.status !== undefined) Object.assign(set, { status: changes.status, statusChangedAt: new Date() });
  if (changes.hidden !== undefined) set.hidden = changes.hidden;
  // Upsert: the row is created the first time the student changes this chapter.
  const upsert = () =>
    SyllabusChapter.findOneAndUpdate(
      { userId, kind: 'builtin', builtinId: chapter.id },
      { $set: set },
      { upsert: true, returnDocument: 'after', lean: true },
    );
  let row;
  try {
    row = await upsert();
  } catch (error) {
    // Two taps at the same moment can both try to CREATE the row; the unique index lets one win,
    // and the other simply updates the row that now exists.
    if (error.code !== 11000) throw error;
    row = await upsert();
  }
  return builtinView(chapter, row);
}

async function updateCustomChapter(userId, chapterId, changes) {
  if (changes.hidden !== undefined) throw new AppError(400, 'Only built-in chapters can be hidden. Delete your own chapter instead.');
  const row = await SyllabusChapter.findOne({ _id: chapterId, userId, kind: 'custom' });
  if (!row) throw notFound();
  if (changes.status !== undefined) {
    row.status = changes.status;
    row.statusChangedAt = new Date();
  }
  if (changes.name !== undefined && keyOf(changes.name) !== row.nameKey) {
    const { builtins } = await loadSubjects(userId);
    const section = builtins.find((s) => keyOf(s.subject) === row.subjectKey);
    if (section?.chapters.some((chapter) => keyOf(chapter.name) === keyOf(changes.name))) throw duplicate(row.subject, changes.name);
    row.name = changes.name;
    row.nameKey = keyOf(changes.name);
  } else if (changes.name !== undefined) {
    row.name = changes.name; // only the capitals changed
  }
  try {
    await row.save();
  } catch (error) {
    if (error.code === 11000) throw duplicate(row.subject, changes.name);
    throw error;
  }
  return customView(row);
}

/** Only the student's own chapters can be deleted (built-in ones can be hidden). */
export async function deleteChapter(userId, chapterId) {
  if (!OBJECT_ID.test(chapterId)) {
    if (BUILTIN_CHAPTERS.has(chapterId)) throw new AppError(400, "Built-in chapters can't be deleted. Hide it instead.");
    throw notFound();
  }
  const { deletedCount } = await SyllabusChapter.deleteOne({ _id: chapterId, userId, kind: 'custom' });
  if (!deletedCount) throw notFound();
  return getSyllabus(userId);
}
