// /api/push/* — push notification devices. Students only (supporters keep Telegram, owner's choice).
import { Router } from 'express';
import * as pushController from '../controllers/push.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { subscribeSchema, unsubscribeSchema } from '../validators/push.schemas.js';

export const pushRouter = Router();

pushRouter.use(requireAuth, requireRole('student'));

pushRouter.get('/config', pushController.config); // → { enabled, publicKey }
pushRouter.post('/subscribe', validate({ body: subscribeSchema }), pushController.subscribe);
pushRouter.post('/unsubscribe', validate({ body: unsubscribeSchema }), pushController.unsubscribe);
pushRouter.post('/test', pushController.test);
