// /api/exams — the student's own exams (students only). Supporters get names + dates in the overview.
import { Router } from 'express';
import * as examController from '../controllers/exam.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { addExamSchema, examParamsSchema, updateExamSchema } from '../validators/exam.schemas.js';

export const examRouter = Router();
examRouter.use(requireAuth, requireRole('student'));
examRouter.get('/', examController.list);
examRouter.post('/', validate({ body: addExamSchema }), examController.add);
examRouter.patch('/:examId', validate({ params: examParamsSchema, body: updateExamSchema }), examController.update);
examRouter.delete('/:examId', validate({ params: examParamsSchema }), examController.remove);
