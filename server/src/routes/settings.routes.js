// /api/settings — students only.  /api/onboarding — any logged-in user.
import { Router } from 'express';
import * as settingsController from '../controllers/settings.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { completeOnboardingSchema, updateSettingsSchema } from '../validators/settings.schemas.js';

export const settingsRouter = Router();
settingsRouter.use(requireAuth, requireRole('student'));
settingsRouter.get('/', settingsController.get);
settingsRouter.patch('/', validate({ body: updateSettingsSchema }), settingsController.update);

export const onboardingRouter = Router();
onboardingRouter.use(requireAuth);
onboardingRouter.post('/complete', validate({ body: completeOnboardingSchema }), settingsController.completeOnboarding);
onboardingRouter.post('/student-profile', settingsController.addStudentProfile); // a supporter who studies too
