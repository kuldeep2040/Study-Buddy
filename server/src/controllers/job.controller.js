// Scheduled jobs, triggered from outside (cron-job.org) because Render's free server sleeps.
import { autoStopExpiredSessions } from '../services/session.service.js';
import { sendDaySummaries } from '../services/daySummary.service.js';

export async function autoStop(req, res) {
  const closed = await autoStopExpiredSessions();
  console.info(`[job] auto-stop: closed ${closed} session(s)`);
  // Backup for the 11 PM day summary, in case the ticker missed it (e.g. the server just woke up).
  // Never fails the job: errors are logged inside.
  const daySummaries = await sendDaySummaries().catch((error) => {
    console.error(`[job] day summary: ${error.message}`);
    return 0;
  });
  res.json({ job: 'auto-stop', closed, daySummaries, ranAt: new Date().toISOString() });
}
