// Collects every router under /api. New feature routers get added here.
import { Router } from 'express';
import { authRouter } from './auth.routes.js';
import { subjectRouter } from './subject.routes.js';
import { sessionRouter } from './session.routes.js';
import { linkRouter } from './link.routes.js';
import { supporterRouter } from './supporter.routes.js';
import { jobRouter } from './job.routes.js';
import { settingsRouter, onboardingRouter } from './settings.routes.js';
import { historyRouter } from './history.routes.js';
import { telegramRouter } from './telegram.routes.js';
import { boostRouter } from './boost.routes.js';
import { pushRouter } from './push.routes.js';
import { revisionRouter, topicRouter } from './revision.routes.js';
import { statsRouter } from './stats.routes.js';
import { examRouter } from './exam.routes.js';
import { mockTestRouter } from './mockTest.routes.js';
import { syllabusRouter } from './syllabus.routes.js';
import { ipCheck } from '../middleware/ipCheck.js'; // temporary, see the file

export const apiRouter = Router();

apiRouter.get('/health', ipCheck, (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

apiRouter.use('/auth', authRouter);
apiRouter.use('/subjects', subjectRouter);
apiRouter.use('/sessions', sessionRouter);
apiRouter.use('/links', linkRouter);
apiRouter.use('/supporter', supporterRouter);
apiRouter.use('/jobs', jobRouter);
apiRouter.use('/settings', settingsRouter);
apiRouter.use('/onboarding', onboardingRouter);
apiRouter.use('/history', historyRouter);
apiRouter.use('/telegram', telegramRouter);
apiRouter.use('/boosts', boostRouter);
apiRouter.use('/push', pushRouter);
apiRouter.use('/topics', topicRouter);
apiRouter.use('/revisions', revisionRouter);
apiRouter.use('/stats', statsRouter);
apiRouter.use('/exams', examRouter);
apiRouter.use('/mock-tests', mockTestRouter);
apiRouter.use('/syllabus', syllabusRouter);
