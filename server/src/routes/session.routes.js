// /api/sessions/* — students only.
import { Router } from 'express';
import * as sessionController from '../controllers/session.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { sessionParamsSchema, startSessionSchema } from '../validators/session.schemas.js';

export const sessionRouter = Router();

sessionRouter.use(requireAuth, requireRole('student'));

sessionRouter.post('/start', validate({ body: startSessionSchema }), sessionController.start);
sessionRouter.post('/pause', sessionController.pause); // pause focus time (session stays open)
sessionRouter.post('/resume', sessionController.resume); // after a pause, or start the next Pomodoro round
sessionRouter.post('/stop', sessionController.stop);
sessionRouter.get('/active', sessionController.active);
sessionRouter.get('/today', sessionController.today);
// The app asks this when the session it last saw running has gone (e.g. auto-stopped while closed).
sessionRouter.get('/:sessionId/summary', validate({ params: sessionParamsSchema }), sessionController.summary);
