// /api/boosts/* — the STUDENT's side of boosts (see what supporters sent, hide, thank).
// Sending a boost is a supporter route: POST /api/supporter/students/:studentId/boosts.
import { Router } from 'express';
import * as boostController from '../controllers/boost.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { markSeenSchema, boostParamsSchema } from '../validators/boost.schemas.js';

export const boostRouter = Router();

boostRouter.use(requireAuth, requireRole('student'));

boostRouter.get('/', boostController.listMine);
boostRouter.post('/seen', validate({ body: markSeenSchema }), boostController.markSeen);
boostRouter.post('/:boostId/thanks', validate({ params: boostParamsSchema }), boostController.thank);
