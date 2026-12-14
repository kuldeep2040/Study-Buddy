// /api/stats — students only (a linked supporter gets the streak inside the student overview).
import { Router } from 'express';
import * as statsController from '../controllers/stats.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';

export const statsRouter = Router();
statsRouter.use(requireAuth, requireRole('student'));
statsRouter.get('/streak', statsController.streak);
