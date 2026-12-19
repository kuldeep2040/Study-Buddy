// ONE subject list for everything a student does (owner, 2026-12-20): the study picker, revision
// topics and the Syllabus tab all use it, so subjects and syllabus always go hand in hand.
//   1. Built-in sections switched on by the exam names: JEE / NEET subjects, DSA patterns.
//      Locked: they can't be renamed or deleted (they go away only if the exam is removed).
//   2. The student's own subjects (Settings.subjects). One that means a built-in section
//      ("Maths" for a JEE student → "Mathematics") is folded into it, never shown twice.
import { Exam } from '../models/Exam.js';
import { DEFAULT_SUBJECTS, Settings } from '../models/Settings.js';
import { SYLLABUSES, SUBJECT_ALIASES, builtinSectionsFor, detectSyllabuses } from '../content/syllabus.js';
import { getOrCreateSettings } from './settings.service.js';

export const MAX_OWN_SUBJECTS = 20;
export const keyOf = (text) => text.trim().toLowerCase();
const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The built-in section this name means ("maths" → Mathematics, "physics " → Physics), or undefined. */
export function builtinFor(name, builtins) {
  const key = keyOf(name);
  return builtins.find((section) => keyOf(section.subject) === key || section.subject === SUBJECT_ALIASES[key]);
}

const isUntouchedDefaults = (subjects) =>
  subjects.length === DEFAULT_SUBJECTS.length && DEFAULT_SUBJECTS.every((name) => subjects.some((s) => keyOf(s.name) === keyOf(name)));

/**
 * Keeps the starting subjects sensible (each change only if the list is still exactly as expected):
 * - A built-in list is on and the student never changed Physics / Chemistry / Maths → drop them
 *   (a DSA student shouldn't see them; for JEE they are the built-in ones anyway).
 * - No built-in list and no own subjects (e.g. the DSA exam was deleted) → give the defaults back,
 *   so there's always something to study.
 */
async function tidyStartingSubjects(settings, keys) {
  if (keys.length && isUntouchedDefaults(settings.subjects)) {
    const filter = { _id: settings._id, subjects: { $size: DEFAULT_SUBJECTS.length } };
    return (await Settings.findOneAndUpdate(filter, { $set: { subjects: [] } }, { returnDocument: 'after' })) ?? settings;
  }
  if (!keys.length && settings.subjects.length === 0) {
    const update = { $set: { subjects: DEFAULT_SUBJECTS.map((name) => ({ name })) } };
    return (await Settings.findOneAndUpdate({ _id: settings._id, subjects: { $size: 0 } }, update, { returnDocument: 'after' })) ?? settings;
  }
  return settings;
}

/**
 * Everything about this student's subjects:
 *   keys     ['jee' | 'neet' | 'dsa'] switched on by their exam names
 *   settings the Settings document (for changing own subjects)
 *   builtins [{ subject, unit, chapters }] built-in sections, in screen order
 *   own      Settings sub-documents that are real own subjects (not folded into a built-in one)
 *   ownUnit  what one item of an own section is called: 'question' for a DSA-only student
 *   list     [{ id, name, builtIn, from, unit }] → what the browser shows, built-in ones first
 */
export async function loadSubjects(userId) {
  const [exams, found] = await Promise.all([Exam.find({ userId }, { name: 1 }).lean(), getOrCreateSettings(userId)]);
  const keys = detectSyllabuses(exams.map((exam) => exam.name));
  const settings = await tidyStartingSubjects(found, keys);
  const builtins = builtinSectionsFor(keys);
  const own = settings.subjects.filter((s) => !builtinFor(s.name, builtins));
  const ownUnit = keys.length === 1 && keys[0] === 'dsa' ? 'question' : 'chapter';
  const fromLabel = (subject) =>
    keys
      .filter((key) => SYLLABUSES[key].subjects.some((section) => section.subject === subject))
      .map((key) => SYLLABUSES[key].label)
      .join(' · ');

  const defaultList = [
    ...builtins.map((b) => ({ id: `builtin-${slug(b.subject)}`, name: b.subject, builtIn: true, from: fromLabel(b.subject), unit: b.unit })),
    ...own.map((s) => ({ id: s._id.toString(), name: s.name, builtIn: false, from: null, unit: ownUnit })),
  ];
  const order = settings.subjectOrder ?? [];
  const position = (name) => {
    const index = order.indexOf(keyOf(name));
    if (index !== -1) return index;
    const fallback = defaultList.findIndex((s) => keyOf(s.name) === keyOf(name));
    return order.length + (fallback === -1 ? defaultList.length : fallback); // an older chapter-only section: last
  };
  // The student's own order (Edit → ↑ ↓); subjects they never moved keep the default order after.
  const list = [...defaultList].sort((a, b) => position(a.name) - position(b.name));
  return { keys, settings, builtins, own, ownUnit, list, position, fromLabel };
}

/**
 * Which exam group a syllabus section is shown under: { label, rank }. Built-in sections by the
 * exam(s) they come from ("JEE Main", or "JEE Main · NEET UG" for the shared Physics/Chemistry,
 * shown first), the student's own subjects last ("Your subjects").
 */
export function groupFor(context, section) {
  if (!section.builtIn) return { label: 'Your subjects', rank: 1000 };
  const label = context.fromLabel(section.subject);
  const keys = context.keys.filter((key) => label.split(' · ').includes(SYLLABUSES[key].label));
  return { label, rank: Math.min(...keys.map((key) => context.keys.indexOf(key))) * 10 - keys.length };
}

/** The subject's name as the student's list spells it (built-in names win: "maths" → "Mathematics"), or null. */
export function nameInList({ list, builtins }, name) {
  return list.find((s) => keyOf(s.name) === keyOf(name))?.name ?? builtinFor(name, builtins)?.subject ?? null;
}
