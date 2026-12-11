import { z } from 'zod';
import { dateString, objectId, subjectName } from './common.schemas.js';

/** A topic name: trimmed, 1–80 characters. */
const topicName = z
  .string({ error: 'Please enter a topic' })
  .trim()
  .min(1, { error: 'Please enter a topic' })
  .max(80, { error: 'Topic must be at most 80 characters' });

/**
 * POST /api/topics. studiedOn defaults to today. sessionId = from "What did you cover?" after a
 * session (the study day is then that session's day, so studiedOn isn't needed).
 */
export const addTopicSchema = z.object({
  subject: subjectName,
  name: topicName,
  studiedOn: dateString('study day').optional(),
  sessionId: objectId('session id').optional(),
});

export const renameTopicSchema = z.object({ name: topicName });

export const topicParamsSchema = z.object({ topicId: objectId('topic id') });
export const revisionParamsSchema = z.object({ revisionId: objectId('revision id') });
