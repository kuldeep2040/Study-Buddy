// Pure helpers for the Syllabus tab (no React): the chapter statuses (in dropdown order), and
// recounting progress after a change on the phone (so the bars move at once, before the server answers).

/** The statuses, in the order the dropdown lists them. Values match the server, icons are in ui/Icon.jsx. */
export const CHAPTER_STATUSES = [
  { value: 'not-done', icon: 'circle', label: 'Not done' },
  { value: 'in-progress', icon: 'clock', label: 'In progress' },
  { value: 'done', icon: 'check', label: 'Done' },
  { value: 'needs-revision', icon: 'revise', label: 'Needs revision' },
];

const BY_VALUE = new Map(CHAPTER_STATUSES.map((status) => [status.value, status]));

export function statusInfo(value) {
  return BY_VALUE.get(value) ?? CHAPTER_STATUSES[0];
}

/** Which number in `counts` / `totals` belongs to a status. */
export const COUNT_FIELD = { 'not-done': 'notDone', 'in-progress': 'inProgress', done: 'done', 'needs-revision': 'needsRevision' };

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

const UNIT_WORDS = {
  chapter: { one: 'chapter', many: 'chapters', One: 'Chapter' },
  question: { one: 'question', many: 'questions', One: 'Question' },
  topic: { one: 'topic', many: 'topics', One: 'Topic' },
};

/** What one item of a section is called: chapters (JEE / NEET, own subjects) or questions (DSA). */
export function unitWords(unit) {
  return UNIT_WORDS[unit] ?? UNIT_WORDS.chapter;
}

/** The word for the whole syllabus: chapters, questions, or "topics" when both kinds are there. */
export function overallUnitWords(sections) {
  const units = new Set(sections.map((section) => section.unit ?? 'chapter'));
  return units.size > 1 ? UNIT_WORDS.topic : unitWords([...units][0]);
}

/** "JEE Main · NEET UG" → for the subtitle. */
export function syllabusLabel(syllabus) {
  return syllabus.syllabuses.map((s) => s.label).join(' · ');
}

const SAME_SUBJECT = { maths: 'mathematics', math: 'mathematics', bio: 'biology' };
const subjectKey = (name) => {
  const key = name.trim().toLowerCase();
  return SAME_SUBJECT[key] ?? key;
};

/** The section of this subject: the same name (any capitals), else the same meaning ("Maths" → Mathematics). */
export function sectionOf(syllabus, subject) {
  const exact = subject.trim().toLowerCase();
  return (
    syllabus.sections.find((s) => s.subject.toLowerCase() === exact) ??
    syllabus.sections.find((s) => subjectKey(s.subject) === subjectKey(subject)) ??
    null
  );
}

/**
 * Subjects to offer in "Add a chapter": the syllabus sections first, then the student's own
 * subjects (Settings) that aren't already there (any capitals). "Maths" isn't offered next to a
 * built-in "Mathematics" (the server would file it under Mathematics anyway).
 */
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

// Letters and digits only, lower-case: "LinkedList", "Linked List" and "linked-list" all match.
const squash = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Does this chapter match the search box? Every word must appear somewhere in the section name,
 * group or chapter name, in any order ("sum target" → "Pair with Target Sum"), or the whole search
 * without spaces does ("linked list" → "LinkedList Cycle"). An empty search matches everything.
 */
export function matchesSearch(chapter, section, query) {
  const words = query.trim().split(/\s+/).map(squash).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = squash(`${section.subject} ${chapter.group ?? ''} ${chapter.name}`);
  return words.every((word) => haystack.includes(word)) || haystack.includes(words.join(''));
}

/**
 * Chapters of one section to show for a status filter ('all' or a status value) and a search.
 * While searching, hidden chapters are found too (shown crossed out, so they can be shown again).
 */
export function visibleChapters(section, { filter = 'all', showHidden = false, query = '' } = {}) {
  const searching = query.trim() !== '';
  return section.chapters.filter(
    (chapter) =>
      (showHidden || searching || !chapter.hidden) &&
      (filter === 'all' || chapter.status === filter) &&
      matchesSearch(chapter, section, query),
  );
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
export const EXAM_QUICK_PICKS = ['JEE Main', 'JEE Advanced', 'NEET UG', 'DSA Interview'];
