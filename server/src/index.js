// Entry point: check env → connect to MongoDB → start listening.
// We only accept requests once the database is ready.
import { env } from './config/env.js'; // validates .env first; exits with a clear message if wrong
import { app } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { startPomodoroTicker } from './jobs/pomodoroTicker.js';

try {
  await connectDB();
} catch (error) {
  // Hide the connection string, just in case a driver error ever includes it.
  const safeMessage = String(error.message).split(env.MONGODB_URI).join('[MONGODB_URI]');
  console.error(`❌ Could not connect to MongoDB: ${safeMessage}`);
  console.error('   Check MONGODB_URI in server/.env and Network Access in MongoDB Atlas.');
  process.exit(1);
}

const server = app.listen(env.PORT, () => {
  console.info(`✅ Study Buddy API running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

// Pomodoro "round done" / "break over" notifications, even when the student's app is closed.
const stopPomodoroTicker = env.POMODORO_TICKER === 'on' ? startPomodoroTicker() : () => {};
if (env.POMODORO_TICKER === 'off') console.info('ℹ️  Pomodoro ticker is off (POMODORO_TICKER=off)');

// Render sends SIGTERM when it stops/redeploys the server: finish open requests, then close the DB.
async function shutdown(signal) {
  console.info(`${signal} received — shutting down…`);
  stopPomodoroTicker();
  server.close(async () => {
    await disconnectDB();
    process.exit(0);
  });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// A promise that failed with nobody catching it, or an error thrown outside any request: the
// server is now in an unknown state. Log it clearly (full stack, for us), then stop; Render
// restarts the service automatically. A hard exit after 10 s in case open requests never finish.
let crashing = false;
function crash(kind, error) {
  console.error(`💥 [process] ${kind} — shutting down so Render restarts the server:`, error);
  if (crashing) return;
  crashing = true;
  stopPomodoroTicker();
  setTimeout(() => process.exit(1), 10_000).unref();
  server.close(async () => {
    await disconnectDB().catch(() => {});
    process.exit(1);
  });
}
process.on('unhandledRejection', (reason) => crash('unhandled-rejection', reason));
process.on('uncaughtException', (error) => crash('uncaught-exception', error));
