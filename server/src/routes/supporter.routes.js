// /api/supporter/* — supporters only. Student data is READ-ONLY (GET routes only).
// The only POSTs create the supporter's OWN things: a boost (their message to the student) and
// their Telegram connection. Neither changes anything that belongs to the student.
import { Router } from 'express';
import * as supporterController from '../controllers/supporter.controller.js';
import * as historyController from '../controllers/history.controller.js';
import * as boostController from '../controllers/boost.controller.js';
import * as revisionController from '../controllers/revision.controller.js';
import * as mockTestController from '../controllers/mockTest.controller.js';
import * as syllabusController from '../controllers/syllabus.controller.js';
import { sendBoostSchema } from '../validators/boost.schemas.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { requireLinkedStudent } from '../middleware/requireLinkedStudent.js';
import { validate } from '../middleware/validate.js';
import { studentParamsSchema, linkParamsSchema } from '../validators/link.schemas.js';
import { historyQuerySchema } from '../validators/history.schemas.js';

export const supporterRouter = Router();

supporterRouter.use(requireAuth, requireRole('supporter'));

supporterRouter.get('/students', supporterController.dashboard);

// Every route touching ONE student's data goes through requireLinkedStudent (DB check each time).
supporterRouter.get(
  '/students/:studentId/overview',
  validate({ params: studentParamsSchema }),
  requireLinkedStudent,
  supporterController.studentOverview,
);
supporterRouter.get(
  '/students/:studentId/history',
  validate({ params: studentParamsSchema, query: historyQuerySchema }),
  requireLinkedStudent,
  historyController.ofLinkedStudent,
);
// The student's revision planner: due/late revisions + every topic's progress (owner: full list).
supporterRouter.get(
  '/students/:studentId/revisions',
  validate({ params: studentParamsSchema }),
  requireLinkedStudent,
  revisionController.ofLinkedStudent,
);
// The student's mock tests (scores, subjects, mistakes, rank): read-only.
supporterRouter.get(
  '/students/:studentId/mock-tests',
  validate({ params: studentParamsSchema }),
  requireLinkedStudent,
  mockTestController.ofLinkedStudent,
);
// The student's syllabus tracker (chapters + status, hidden ones marked hidden): read-only.
supporterRouter.get(
  '/students/:studentId/syllabus',
  validate({ params: studentParamsSchema }),
  requireLinkedStudent,
  syllabusController.ofLinkedStudent,
);
// Send a boost (the supporter's own message; max BOOST_DAILY_LIMIT a day per student).
supporterRouter.post(
  '/students/:studentId/boosts',
  validate({ params: studentParamsSchema, body: sendBoostSchema }),
  requireLinkedStudent,
  boostController.send,
);

// The supporter's OWN Telegram connection for one link (not student data).
supporterRouter.post('/links/:linkId/telegram', validate({ params: linkParamsSchema }), supporterController.connectTelegram);
supporterRouter.delete('/links/:linkId/telegram', validate({ params: linkParamsSchema }), supporterController.disconnectTelegram);
