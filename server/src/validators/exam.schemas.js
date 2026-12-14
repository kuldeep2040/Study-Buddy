import { z } from 'zod';
import { dateString, objectId } from './common.schemas.js';

const examName = z
  .string({ error: 'Please enter the exam name' })
  .trim()
  .min(1, { error: 'Please enter the exam name' })
  .max(60, { error: 'Exam name must be at most 60 characters' });

export const addExamSchema = z.object({ name: examName, date: dateString('exam date') });

// PATCH: name and/or date.
export const updateExamSchema = z
  .object({ name: examName, date: dateString('exam date') })
  .partial()
  .refine((body) => Object.keys(body).length > 0, { error: 'Nothing to update' });

export const examParamsSchema = z.object({ examId: objectId('exam id') });
