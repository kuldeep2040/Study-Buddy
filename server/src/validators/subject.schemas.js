import { z } from 'zod';
import { objectId, subjectName } from './common.schemas.js';

export const subjectBodySchema = z.object({ name: subjectName });

/** PUT /api/subjects/order: every subject's name, in the new order (built-in ones too). */
export const subjectOrderSchema = z.object({
  order: z.array(subjectName, { error: 'order must be a list of subject names' }).max(60, { error: 'Too many subjects' }),
});

export const subjectParamsSchema = z.object({ subjectId: objectId('subject id') });
