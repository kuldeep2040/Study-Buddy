// Pure helpers for the Tests tab (student) and the supporter's read-only copy: numbers, the exam
// filter, the summary tiles, the graph's series and the "was N last test" mistake lines.
// Tests arrive from the API newest first; anything about "progress" works on them oldest first.

const shortDayFormatter = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** 'YYYY-MM-DD' → "7 Dec" (graph labels). The date string IS the India day, so no shifting. */
export function shortDay(dateString) {
  return shortDayFormatter.format(new Date(`${dateString}T00:00:00Z`));
}

/** 182 → "182", 72.5 → "72.5", -4 → "-4". Same rule as the server's Telegram text. */
export function formatMarks(value) {
  return String(Math.round(value * 100) / 100);
}

/** 60.7 → "60.7%". */
export function formatPercent(value) {
  return `${Math.round(value * 10) / 10}%`;
}

export const round1 = (value) => Math.round(value * 10) / 10;

/** Oldest first: by day, then by when they were added (two tests on one day). */
export function chronological(tests) {
  return [...tests].sort((a, b) => a.date.localeCompare(b.date) || String(a.createdAt).localeCompare(String(b.createdAt)));
}

/**
 * Exam filter chips: "All", then each exam that has tests (most recently tested first), then
 * "No exam" if some tests have one and some don't. Empty list (fewer than two groups) = no chips.
 */
export function examFilterOptions(tests) {
  const exams = new Map();
  for (const test of tests) if (test.examId && !exams.has(test.examId)) exams.set(test.examId, test.examName ?? 'Exam');
  const someWithout = tests.some((test) => !test.examId);
  // Only worth showing when there are at least two groups to choose between.
  if (exams.size + (someWithout ? 1 : 0) < 2) return [];
  const options = [{ value: 'all', label: 'All' }, ...[...exams].map(([value, label]) => ({ value, label }))];
  if (someWithout) options.push({ value: 'none', label: 'No exam' });
  return options;
}

export function filterTests(tests, filter) {
  if (filter === 'all') return tests;
  if (filter === 'none') return tests.filter((test) => !test.examId);
  return tests.filter((test) => test.examId === filter);
}

/**
 * The tiles over a (filtered) list: last test + its change vs the one before, best, average of the
 * last 5. null when there are no tests.
 */
export function buildSummary(tests) {
  if (tests.length === 0) return null;
  const ordered = chronological(tests);
  const last = ordered.at(-1);
  const previous = ordered.at(-2) ?? null;
  const best = ordered.reduce((top, test) => (test.percent > top.percent ? test : top), ordered[0]);
  const recent = ordered.slice(-5);
  return {
    count: ordered.length,
    last,
    change: previous ? round1(last.percent - previous.percent) : null,
    best,
    average: round1(recent.reduce((total, test) => total + test.percent, 0) / recent.length),
    averageOf: recent.length,
  };
}

/** Subject names that appear in these tests (first appearance first), for the graph's toggles. */
export function subjectsInTests(tests) {
  const names = [];
  for (const test of chronological(tests)) {
    for (const item of test.subjects) if (!names.some((name) => name.toLowerCase() === item.subject.toLowerCase())) names.push(item.subject);
  }
  return names;
}

/** The test taken just before this one (same exam if it has one), or null. */
export function previousTest(test, allTests) {
  const scope = test.examId ? allTests.filter((other) => other.examId === test.examId) : allTests;
  const ordered = chronological(scope);
  const index = ordered.findIndex((other) => other.id === test.id);
  return index > 0 ? ordered[index - 1] : null;
}

const MISTAKE_KINDS = [
  { key: 'wrong', label: 'Wrong answers' },
  { key: 'silly', label: 'Silly mistakes' },
  { key: 'notAttempted', label: 'Not attempted' },
];

/**
 * "Silly mistakes: 2 (was 5 last test) 👏". One line per count the student filled in; `was` only
 * when the previous test has that count too; `better` = fewer than last time (worth a 👏).
 */
export function mistakeLines(test, previous) {
  if (!test.mistakes) return [];
  return MISTAKE_KINDS.filter(({ key }) => test.mistakes[key] !== null).map(({ key, label }) => {
    const was = previous?.mistakes?.[key] ?? null;
    return { key, label, value: test.mistakes[key], was, better: was !== null && test.mistakes[key] < was };
  });
}

/** "Percentile 97.12 · Rank 12,345" (or just one of them), '' when neither was given. */
export function rankLine(test) {
  return [
    test.percentile !== null && `Percentile ${test.percentile}`,
    test.rank !== null && `Rank ${test.rank.toLocaleString('en-IN')}`,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** The graph's vertical range in %: always up to 100; down to 0, or lower (in steps of 10) for negative scores. */
export function percentRange(percents) {
  const lowest = Math.min(0, ...percents);
  return { min: lowest < 0 ? Math.floor(lowest / 10) * 10 : 0, max: 100 };
}
