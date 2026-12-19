// The "Add / edit a mock test" form's logic, kept out of the component so it can be tested:
//   initialFormState → what the boxes start with (smart defaults from the last test)
//   checkForm        → friendly errors (same rules as the server) + the request body
//   mapServerErrors  → the server's field names → this form's boxes
//   liveTotal        → "Total 118.5 / 300 (39.5%)" while typing
import { round1 } from './mockTests.js';

/**
 * Defaults when ADDING: today; the same exam as the last test (if it still exists), else the next
 * upcoming exam; the same way of entering marks as last time; and last time's maximum marks
 * (mock tests of one exam are usually out of the same marks).
 */
export function initialFormState({ test = null, tests = [], exams = [], subjects = [], today }) {
  const latest = tests.find((other) => other.id !== test?.id) ?? null;
  const source = test ?? null;
  const subjectNames = [...(source?.subjects ?? []).map((item) => item.subject)];
  // DSA topics (Two Pointers…) aren't mock-test sections: they're never offered as mark rows.
  for (const subject of subjects.filter((s) => s.unit !== 'question')) if (!subjectNames.some((name) => name.toLowerCase() === subject.name.toLowerCase())) subjectNames.push(subject.name);

  const savedSubject = (name, list) => list?.find((item) => item.subject.toLowerCase() === name.toLowerCase());
  const rows = subjectNames.map((name) => {
    const mine = savedSubject(name, source?.subjects);
    const last = savedSubject(name, latest?.subjects);
    return { subject: name, score: mine ? String(mine.score) : '', maxScore: mine ? String(mine.maxScore) : !source && last ? String(last.maxScore) : '' };
  });

  let examId = '';
  if (source) examId = source.examId ?? '';
  else if (latest?.examId && exams.some((exam) => exam.id === latest.examId)) examId = latest.examId;
  else examId = exams.find((exam) => exam.daysLeft >= 0)?.id ?? '';

  const usesSubjects = source ? source.subjects.length > 0 : Boolean(latest?.subjects.length);
  const text = (value) => (value === null || value === undefined ? '' : String(value));
  return {
    name: source?.name ?? '',
    date: source?.date ?? today,
    examId,
    mode: usesSubjects ? 'subjects' : 'total',
    score: source && !usesSubjects ? text(source.score) : '',
    maxScore: source ? text(source.maxScore) : latest && !latest.subjects.length ? text(latest.maxScore) : '',
    rows,
    wrong: text(source?.mistakes?.wrong),
    silly: text(source?.mistakes?.silly),
    notAttempted: text(source?.mistakes?.notAttempted),
    rank: text(source?.rank),
    percentile: text(source?.percentile),
  };
}

/** '' → null, '72.5' → 72.5, 'abc' → NaN. */
function parse(text) {
  const trimmed = String(text ?? '').trim();
  return trimmed === '' ? null : Number(trimmed);
}

const filledRows = (form) => form.rows.map((row, index) => ({ ...row, index })).filter((row) => String(row.score).trim() !== '' || String(row.maxScore).trim() !== '');

/** Marks so far, or null if nothing (valid) is typed yet. */
export function liveTotal(form) {
  let score;
  let maxScore;
  if (form.mode === 'subjects') {
    const rows = filledRows(form).map((row) => ({ score: parse(row.score), maxScore: parse(row.maxScore) }));
    if (rows.length === 0 || rows.some((row) => !Number.isFinite(row.score) || !Number.isFinite(row.maxScore))) return null;
    score = rows.reduce((total, row) => total + row.score, 0);
    maxScore = rows.reduce((total, row) => total + row.maxScore, 0);
  } else {
    score = parse(form.score);
    maxScore = parse(form.maxScore);
    if (!Number.isFinite(score) || !Number.isFinite(maxScore)) return null;
  }
  if (maxScore <= 0) return null;
  return { score: Math.round(score * 100) / 100, maxScore: Math.round(maxScore * 100) / 100, percent: round1((score / maxScore) * 100) };
}

function checkMarks(scoreText, maxText, errors, scoreKey, maxKey, what) {
  const score = parse(scoreText);
  const maxScore = parse(maxText);
  if (score === null) errors[scoreKey] = `Enter ${what}`;
  else if (!Number.isFinite(score)) errors[scoreKey] = 'Please enter a number';
  if (maxScore === null) errors[maxKey] = 'Enter the maximum';
  else if (!Number.isFinite(maxScore)) errors[maxKey] = 'Please enter a number';
  else if (maxScore <= 0) errors[maxKey] = 'Must be more than 0';
  if (!errors[scoreKey] && !errors[maxKey]) {
    if (score > maxScore) errors[scoreKey] = "Can't be more than the maximum";
    else if (score < -maxScore) errors[scoreKey] = 'That looks too low';
  }
  return { score, maxScore };
}

function checkCount(text, errors, key) {
  const value = parse(text);
  if (value === null) return null;
  if (!Number.isInteger(value) || value < 0) errors[key] = 'A whole number, 0 or more';
  return value;
}

/**
 * → { errors, body, rowIndexes }. `errors` is empty when the form can be sent; `body` is the request
 * (the full test: an edit sends everything, which the server merges); rowIndexes[i] = which form row
 * the i-th sent subject came from (to put a server error under the right row).
 */
export function checkForm(form, today) {
  const errors = {};
  const name = form.name.trim();
  if (!name) errors.name = 'Please enter the test name';
  if (!form.date) errors.date = 'Please pick the date';
  else if (form.date > today) errors.date = "The test date can't be in the future";

  const body = { name, date: form.date, examId: form.examId || null };
  const rowIndexes = [];
  if (form.mode === 'subjects') {
    const rows = filledRows(form);
    if (rows.length === 0) errors.subjects = 'Enter the marks for at least one subject';
    body.subjects = rows.map((row) => {
      rowIndexes.push(row.index);
      const { score, maxScore } = checkMarks(row.score, row.maxScore, errors, `rows.${row.index}.score`, `rows.${row.index}.maxScore`, 'marks');
      return { subject: row.subject, score, maxScore };
    });
  } else {
    const { score, maxScore } = checkMarks(form.score, form.maxScore, errors, 'score', 'maxScore', 'your marks');
    Object.assign(body, { subjects: [], score, maxScore });
  }

  const wrong = checkCount(form.wrong, errors, 'wrong');
  const silly = checkCount(form.silly, errors, 'silly');
  const notAttempted = checkCount(form.notAttempted, errors, 'notAttempted');
  if (!errors.wrong && !errors.silly && wrong !== null && silly !== null && silly > wrong) {
    errors.silly = "Can't be more than wrong answers";
  }
  body.mistakes = wrong === null && silly === null && notAttempted === null ? null : { wrong, silly, notAttempted };

  const rank = parse(form.rank);
  if (rank !== null && (!Number.isInteger(rank) || rank < 1)) errors.rank = 'A whole number, 1 or more';
  const percentile = parse(form.percentile);
  if (percentile !== null && !(percentile >= 0 && percentile <= 100)) errors.percentile = 'Between 0 and 100';
  body.rank = rank;
  body.percentile = percentile;

  return { errors, body, rowIndexes };
}

/** Server field → form box: 'subjects.1.score' → 'rows.<row>.score', 'mistakes.silly' → 'silly'. */
export function mapServerErrors(fieldErrors, rowIndexes) {
  const mapped = {};
  for (const [field, message] of Object.entries(fieldErrors)) {
    const subject = field.match(/^subjects\.(\d+)\.(score|maxScore|subject)$/);
    if (subject) {
      const row = rowIndexes[Number(subject[1])] ?? 0;
      mapped[`rows.${row}.${subject[2] === 'maxScore' ? 'maxScore' : 'score'}`] = message;
    } else if (field.startsWith('mistakes.')) {
      mapped[field.slice('mistakes.'.length)] = message;
    } else {
      mapped[field] = message;
    }
  }
  return mapped;
}
