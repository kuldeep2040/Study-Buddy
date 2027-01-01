// /api/boosts/* — the STUDENT's side of boosts (see what supporters sent, hide, reply).
// Sending a boost is a supporter route: POST /api/supporter/students/:studentId/boosts.
import { Router } from 'express';
import * as boostController from '../controllers/boost.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { earlierBoostsSchema, markSeenSchema, boostParamsSchema, replyBoostSchema } from '../validators/boost.schemas.js';

export const boostRouter = Router();

boostRouter.use(requireAuth, requireRole('student'));

boostRouter.get('/', boostController.listMine);
boostRouter.get('/earlier', validate({ query: earlierBoostsSchema }), boostController.listEarlier);
boostRouter.post('/seen', validate({ body: markSeenSchema }), boostController.markSeen);
boostRouter.post('/:boostId/reply', validate({ params: boostParamsSchema, body: replyBoostSchema }), boostController.reply);
// Older app versions (a tab left open during a deploy) still call /thanks: same as replying "Thanks".
boostRouter.post('/:boostId/thanks', validate({ params: boostParamsSchema }), boostController.thank);
