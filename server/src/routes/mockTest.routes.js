// /api/mock-tests — the student's own mock tests (students only).
// Supporters read them via GET /api/supporter/students/:studentId/mock-tests.
import { Router } from 'express';
import * as mockTestController from '../controllers/mockTest.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { addMockTestSchema, mockTestParamsSchema, updateMockTestSchema } from '../validators/mockTest.schemas.js';

export const mockTestRouter = Router();
mockTestRouter.use(requireAuth, requireRole('student'));
mockTestRouter.get('/', mockTestController.list);
mockTestRouter.post('/', validate({ body: addMockTestSchema }), mockTestController.add);
mockTestRouter.patch('/:testId', validate({ params: mockTestParamsSchema, body: updateMockTestSchema }), mockTestController.update);
mockTestRouter.delete('/:testId', validate({ params: mockTestParamsSchema }), mockTestController.remove);
