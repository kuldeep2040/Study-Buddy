// /api/auth/* — URL → (middleware) → controller. No logic here, just wiring.
import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { signupSchema, loginSchema, changePasswordSchema } from '../validators/auth.schemas.js';
import { loginPerAccountLimit, loginPerIpLimit, signupLimit, changePasswordLimit } from '../middleware/rateLimits.js';

export const authRouter = Router();

// Order matters: validate() first (a typo in the form isn't a "try", and the per-account limit
// needs the cleaned-up email), then the rate limits, then the controller.
authRouter.post('/signup', validate({ body: signupSchema }), signupLimit, authController.signup);
authRouter.post(
  '/login',
  validate({ body: loginSchema }),
  loginPerAccountLimit,
  loginPerIpLimit,
  authController.login,
);
authRouter.post('/logout', authController.logout);
// Logged in (either role): change my password → logs out my other devices.
authRouter.post(
  '/change-password',
  requireAuth,
  validate({ body: changePasswordSchema }),
  changePasswordLimit,
  authController.changePassword,
);
authRouter.get('/me', requireAuth, authController.me);
