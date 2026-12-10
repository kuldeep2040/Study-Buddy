import { z } from 'zod';
import { objectId } from './common.schemas.js';
import { BOOST_PRESET_KEYS, BOOST_MAX_LENGTH } from '../utils/boostPresets.js';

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

/** POST /boosts/seen → { ids: [...] } */
export const markSeenSchema = z.object({
  ids: z.array(objectId('boost id'), { error: 'ids must be a list' }).min(1, { error: 'No boosts given' }).max(50),
});

export const boostParamsSchema = z.object({ boostId: objectId('boost id') });
