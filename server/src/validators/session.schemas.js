import { z } from 'zod';
import { objectId, subjectName } from './common.schemas.js';

export const startSessionSchema = z.object({
  subject: subjectName,
  mode: z.enum(['normal', 'pomodoro'], { error: "Mode must be 'normal' or 'pomodoro'" }).default('normal'),
});

export const sessionParamsSchema = z.object({ sessionId: objectId('session id') });
