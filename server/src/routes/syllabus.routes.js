// /api/syllabus — the student's syllabus tracker (students only). Supporters read it through
// /api/supporter/students/:studentId/syllabus.
import { Router } from 'express';
import * as syllabusController from '../controllers/syllabus.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { addChapterSchema, chapterParamsSchema, updateChapterSchema } from '../validators/syllabus.schemas.js';

export const syllabusRouter = Router();
syllabusRouter.use(requireAuth, requireRole('student'));
syllabusRouter.get('/', syllabusController.get);
syllabusRouter.post('/chapters', validate({ body: addChapterSchema }), syllabusController.addChapter);
syllabusRouter.patch(
  '/chapters/:chapterId',
  validate({ params: chapterParamsSchema, body: updateChapterSchema }),
  syllabusController.updateChapter,
);
syllabusRouter.delete('/chapters/:chapterId', validate({ params: chapterParamsSchema }), syllabusController.deleteChapter);
