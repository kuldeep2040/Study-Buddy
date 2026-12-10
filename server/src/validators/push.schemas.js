import { z } from 'zod';
import { isAllowedPushEndpoint, MAX_ENDPOINT_LENGTH } from '../utils/pushEndpoint.js';

const endpoint = z
  .string({ error: 'Missing endpoint' })
  .max(MAX_ENDPOINT_LENGTH)
  .refine(isAllowedPushEndpoint, { error: 'This push service is not supported' });

// base64url text (letters, digits, - and _), the format browsers use for the two keys.
const base64url = (min, max, label) =>
  z.string({ error: `Missing ${label}` }).regex(new RegExp(`^[A-Za-z0-9_-]{${min},${max}}={0,2}$`), { error: `Invalid ${label}` });

/**
 * POST /push/subscribe → { subscription: <PushSubscription.toJSON() from the browser> }
 *   { endpoint, expirationTime, keys: { p256dh, auth } }
 * p256dh is a 65-byte public key (~87 chars), auth is 16 bytes (~22 chars).
 */
export const subscribeSchema = z.object({
  subscription: z.object({
    endpoint,
    expirationTime: z.number().nullable().optional(),
    keys: z.object({
      p256dh: base64url(80, 100, 'p256dh key'),
      auth: base64url(16, 30, 'auth key'),
    }),
  }),
});

/** POST /push/unsubscribe → { endpoint } (any string; we only ever delete the user's OWN ones) */
export const unsubscribeSchema = z.object({
  endpoint: z.string({ error: 'Missing endpoint' }).max(MAX_ENDPOINT_LENGTH),
});
