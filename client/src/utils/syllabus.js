// Pure helpers for the Syllabus tab (no React): the chapter statuses (in dropdown order), and
// recounting progress after a change on the phone (so the bars move at once, before the server answers).

/** The statuses, in the order the dropdown lists them. Values match the server. */
export const CHAPTER_STATUSES = [
  { value: 'not-done', emoji: '❌', label: 'Not done' },
  { value: 'in-progress', emoji: '⏳', label: 'In progress' },
  { value: 'done', emoji: '✅', label: 'Done' },
  { value: 'needs-revision', emoji: '🔁', label: 'Needs revision' },
];

const BY_VALUE = new Map(CHAPTER_STATUSES.map((status) => [status.value, status]));

export function statusInfo(value) {
  return BY_VALUE.get(value) ?? CHAPTER_STATUSES[0];
}

const COUNT_FIELD = { 'not-done': 'notDone', 'in-progress': 'inProgress', done: 'done', 'needs-revision': 'needsRevision' };

function countChapters(chapters) {
  const counts = { total: 0, notDone: 0, inProgress: 0, done: 0, needsRevision: 0, hidden: 0 };
  for (const chapter of chapters) {
    if (chapter.hidden) counts.hidden += 1;
    else {
      counts.total += 1;
      counts[COUNT_FIELD[chapter.status]] += 1;
    }
  }
  return counts;
}

/** The same counts the server sends (hidden chapters don't count), worked out from the chapters. */
export function recount(syllabus) {
  const sections = syllabus.sections.map((section) => ({ ...section, counts: countChapters(section.chapters) }));
  return { ...syllabus, sections, totals: countChapters(sections.flatMap((section) => section.chapters)) };
}

/** The syllabus with one chapter replaced (matched by id), counts updated. */
export function replaceChapter(syllabus, chapter) {
  return recount({
    ...syllabus,
    sections: syllabus.sections.map((section) => ({
      ...section,
      chapters: section.chapters.map((current) => (current.id === chapter.id ? { ...current, ...chapter } : current)),
    })),
  });
}

/** Whole-number % of the (not hidden) chapters that are done. 0 when there are none. */
export function percentDone(counts) {
  return counts.total ? Math.round((counts.done / counts.total) * 100) : 0;
}

/** "JEE Main · NEET UG" → for the subtitle. */
export function syllabusLabel(syllabus) {
  return syllabus.syllabuses.map((s) => s.label).join(' · ');
}

/**
 * Subjects to offer in "Add a chapter": the syllabus sections first, then the student's own
 * subjects (Settings) that aren't already there (any capitals). "Maths" isn't offered next to a
 * built-in "Mathematics" (the server would file it under Mathematics anyway).
 */
const SAME_SUBJECT = { maths: 'mathematics', math: 'mathematics', bio: 'biology' };
const subjectKey = (name) => {
  const key = name.trim().toLowerCase();
  return SAME_SUBJECT[key] ?? key;
};

export function subjectChoices(syllabus, settingsSubjects) {
  const seen = new Set();
  const choices = [];
  for (const name of [...syllabus.sections.map((s) => s.subject), ...settingsSubjects.map((s) => s.name)]) {
    const key = subjectKey(name);
    if (seen.has(key)) continue;
    seen.add(key);
    choices.push(name);
  }
  return choices;
}

/** Chapters of one section to show for a status filter ('all' or a status value). */
export function visibleChapters(section, { filter = 'all', showHidden = false } = {}) {
  return section.chapters.filter((chapter) => (showHidden || !chapter.hidden) && (filter === 'all' || chapter.status === filter));
}

/** Chemistry's chapters come in groups (Physical / Inorganic / Organic): [{ group, chapters }]. */
export function groupChapters(chapters) {
  const groups = [];
  for (const chapter of chapters) {
    const last = groups.at(-1);
    if (last && last.group === chapter.group) last.chapters.push(chapter);
    else groups.push({ group: chapter.group, chapters: [chapter] });
  }
  return groups;
}

/** Quick-pick exam names in the exam forms: each switches on a built-in syllabus. */
export const EXAM_QUICK_PICKS = ['JEE Main', 'JEE Advanced', 'NEET UG'];
