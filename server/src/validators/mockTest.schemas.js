// Shapes of mock-test requests. Rules that depend on the WHOLE test (the score fits the maximum,
// silly ≤ wrong, totals = sum of subjects) are checked in services/mockTest.service.js, because an
// edit (PATCH) only sends some fields and the service merges them with what's saved first.
import { z } from 'zod';
import { dateString, objectId, subjectName } from './common.schemas.js';
import { MAX_TEST_SUBJECTS } from '../models/MockTest.js';

export const MAX_MARKS = 10000;
const MAX_RANK = 10_000_000;

/** Marks: up to 2 decimals (some tests give half marks). Rounded so 0.1 + 0.2 never shows 0.30000000004. */
const marks = (label) =>
  z
    .number({ error: `Please enter the ${label}` })
    .min(-MAX_MARKS, { error: `The ${label} look too low` })
    .max(MAX_MARKS, { error: `The ${label} can be at most ${MAX_MARKS}` })
    .transform((value) => Math.round(value * 100) / 100);

const maxMarks = (label) =>
  z
    .number({ error: `Please enter the ${label}` })
    .gt(0, { error: `The ${label} must be more than 0` })
    .max(MAX_MARKS, { error: `The ${label} can be at most ${MAX_MARKS}` })
    .transform((value) => Math.round(value * 100) / 100);

const count = (label) =>
  z
    .number({ error: `${label} must be a number` })
    .int({ error: `${label} must be a whole number` })
    .min(0, { error: `${label} can't be below 0` })
    .max(1000, { error: `${label} can be at most 1000` })
    .nullable()
    .optional();

const testName = z
  .string({ error: 'Please enter the test name' })
  .trim()
  .min(1, { error: 'Please enter the test name' })
  .max(60, { error: 'Test name must be at most 60 characters' });

const subjectScore = z.object({
  subject: subjectName,
  score: marks('marks'),
  maxScore: maxMarks('maximum marks'),
});

const subjects = z
  .array(subjectScore)
  .max(MAX_TEST_SUBJECTS, { error: `At most ${MAX_TEST_SUBJECTS} subjects per test` })
  .superRefine((list, ctx) => {
    const seen = new Set();
    list.forEach((item, index) => {
      const key = item.subject.toLowerCase();
      if (seen.has(key)) ctx.addIssue({ code: 'custom', path: [index, 'subject'], message: `${item.subject} is listed twice` });
      seen.add(key);
    });
  });

const fields = {
  name: testName,
  date: dateString('test date'),
  // null = "not for a particular exam".
  examId: objectId('exam').nullable().optional(),
  score: marks('marks').optional(),
  maxScore: maxMarks('maximum marks').optional(),
  // Empty list / null = total only.
  subjects: subjects.nullable().optional(),
  mistakes: z
    .object({ wrong: count('Wrong answers'), silly: count('Silly mistakes'), notAttempted: count('Not attempted') })
    .nullable()
    .optional(),
  rank: z
    .number({ error: 'Rank must be a number' })
    .int({ error: 'Rank must be a whole number' })
    .min(1, { error: 'Rank starts at 1' })
    .max(MAX_RANK, { error: 'That rank looks too big' })
    .nullable()
    .optional(),
  percentile: z
    .number({ error: 'Percentile must be a number' })
    .min(0, { error: 'Percentile is between 0 and 100' })
    .max(100, { error: 'Percentile is between 0 and 100' })
    .transform((value) => Math.round(value * 1e7) / 1e7) // NTA gives 7 decimals
    .nullable()
    .optional(),
};

export const addMockTestSchema = z.object(fields);

// PATCH: any of the fields (at least one).
export const updateMockTestSchema = z
  .object(fields)
  .partial()
  .refine((body) => Object.keys(body).length > 0, { error: 'Nothing to update' });

export const mockTestParamsSchema = z.object({ testId: objectId('test id') });
