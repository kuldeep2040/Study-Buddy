import { z } from 'zod';
import { subjectName } from './common.schemas.js';
import { CHAPTER_STATUSES } from '../models/SyllabusChapter.js';

/** A chapter name: trimmed, 1–80 characters. */
const chapterName = z
  .string({ error: 'Please enter a chapter name' })
  .trim()
  .min(1, { error: 'Please enter a chapter name' })
  .max(80, { error: 'Chapter name must be at most 80 characters' });

/** POST /api/syllabus/chapters: the student's own chapter. */
export const addChapterSchema = z.object({ subject: subjectName, name: chapterName });

/** PATCH /api/syllabus/chapters/:chapterId: at least one change. */
export const updateChapterSchema = z
  .object({
    status: z.enum(CHAPTER_STATUSES, { error: 'Unknown status' }).optional(),
    hidden: z.boolean({ error: 'hidden must be true or false' }).optional(),
    name: chapterName.optional(),
  })
  .refine((body) => Object.keys(body).length > 0, { error: 'Nothing to change' });

/** A built-in id ('phy-kinematics') or the Mongo id of the student's own chapter. */
export const chapterParamsSchema = z.object({
  chapterId: z.string().regex(/^[a-z0-9-]{1,40}$/i, { error: 'Invalid chapter id' }),
});
