// /api/links/* — invite codes and links. Each route states which role may use it.
import { Router } from 'express';
import * as linkController from '../controllers/link.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { redeemSchema, linkParamsSchema } from '../validators/link.schemas.js';
import { redeemLimit } from '../middleware/rateLimits.js';

export const linkRouter = Router();
const withLinkId = validate({ params: linkParamsSchema });

linkRouter.use(requireAuth); // everything here needs a login

// Student
linkRouter.post('/invite', requireRole('student'), linkController.createInvite);
linkRouter.get('/', requireRole('student'), linkController.listMine);

// Anyone logged in: for a student, the first code that works adds the supporter profile.
linkRouter.post(
  '/redeem',
  validate({ body: redeemSchema }),
  redeemLimit, // max 10 codes that don't work, per supporter, per hour
  linkController.redeem,
);

// Either role — the service checks the user is part of this link (and what that side may do).
linkRouter.post('/:linkId/dismiss-notice', withLinkId, linkController.dismissNotice);
linkRouter.delete('/:linkId', withLinkId, linkController.end);
