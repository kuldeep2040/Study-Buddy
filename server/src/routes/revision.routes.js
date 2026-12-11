// /api/topics/* and /api/revisions/* — the revision planner, students only (their own data).
// Supporters read a linked student's plan through /api/supporter/students/:studentId/revisions.
import { Router } from 'express';
import * as revisionController from '../controllers/revision.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { addTopicSchema, renameTopicSchema, revisionParamsSchema, topicParamsSchema } from '../validators/revision.schemas.js';

export const topicRouter = Router();
topicRouter.use(requireAuth, requireRole('student'));
topicRouter.get('/', revisionController.listTopics);
topicRouter.post('/', validate({ body: addTopicSchema }), revisionController.addTopic);
topicRouter.patch('/:topicId', validate({ params: topicParamsSchema, body: renameTopicSchema }), revisionController.renameTopic);
topicRouter.delete('/:topicId', validate({ params: topicParamsSchema }), revisionController.deleteTopic);

export const revisionRouter = Router();
revisionRouter.use(requireAuth, requireRole('student'));
revisionRouter.get('/today', revisionController.today);
revisionRouter.post('/:revisionId/done', validate({ params: revisionParamsSchema }), revisionController.markDone);
revisionRouter.post('/:revisionId/undo', validate({ params: revisionParamsSchema }), revisionController.undo);
