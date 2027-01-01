import { z } from 'zod';
import { objectId } from './common.schemas.js';
import { BOOST_PRESET_KEYS, BOOST_MAX_LENGTH, BOOST_REPLY_KEYS } from '../utils/boostPresets.js';

/** A boost the supporter writes: trimmed, 1–120 characters. */
export const boostText = z
  .string({ error: 'Please write a message' })
  .trim()
  .min(1, { error: 'Please write a message' })
  .max(BOOST_MAX_LENGTH, { error: `A boost can be at most ${BOOST_MAX_LENGTH} characters` });

/** POST /supporter/students/:studentId/boosts → { preset } OR { text }, never both. */
export const sendBoostSchema = z
  .object({
    preset: z.enum(BOOST_PRESET_KEYS, { error: 'Unknown ready-made boost' }).optional(),
    text: boostText.optional(),
  })
  .refine((body) => (body.preset === undefined) !== (body.text === undefined), {
    error: 'Pick a ready-made boost or write your own (one of the two)',
  });

/** GET /boosts/earlier?limit=20 ("Show older" asks again with a bigger limit) */
export const earlierBoostsSchema = z.object({
  limit: z.coerce.number({ error: 'limit must be a number' }).int().min(1).max(300).default(20),
});

/** POST /boosts/seen → { ids: [...] } */
export const markSeenSchema = z.object({
  ids: z.array(objectId('boost id'), { error: 'ids must be a list' }).min(1, { error: 'No boosts given' }).max(50),
});

export const boostParamsSchema = z.object({ boostId: objectId('boost id') });

/** POST /boosts/:boostId/reply → { reply: 'thanks' | 'okay' } OR { text } (the student's own words), never both. */
export const replyBoostSchema = z
  .object({
    reply: z.enum(BOOST_REPLY_KEYS, { error: 'Unknown quick reply' }).optional(),
    text: z
      .string({ error: 'Please write a reply' })
      .trim()
      .min(1, { error: 'Please write a reply' })
      .max(BOOST_MAX_LENGTH, { error: `A reply can be at most ${BOOST_MAX_LENGTH} characters` })
      .optional(),
  })
  .refine((body) => (body.reply === undefined) !== (body.text === undefined), {
    error: 'Pick a quick reply or write your own (one of the two)',
  });
