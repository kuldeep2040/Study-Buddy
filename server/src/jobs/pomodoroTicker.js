// The Pomodoro ticker: every 20 seconds, while the server is running, bring all running Pomodoro
// sessions up to date (checkPomodoroSessions). That's what sends "🍅 Round done" and
// "⏰ Break over" pushes (and the supporters' ☕ Telegram message) on time when the student's
// app is CLOSED, because then nobody else asks the server.
//
// Why not cron-job.org? It can only call us every few minutes; a break is 5 minutes.
// Why can this work on Render's free plan? The server sleeps after 15 min without requests, but
// the cron job calls it every 14 min, which keeps it awake. (If it's asleep, nothing ticks; the
// lazy checks and the cron job still fix the data later, only the timer pushes would be missed.)
//
// It also sends the 11 PM day-summary push (sendDaySummaries does nothing outside 23:00–23:59 IST).
import { checkPomodoroSessions } from '../services/session.service.js';
import { sendDaySummaries } from '../services/daySummary.service.js';

export const POMODORO_TICK_MS = 20 * 1000;

/** Starts the ticker. Returns a function that stops it (used on shutdown). */
export function startPomodoroTicker(intervalMs = POMODORO_TICK_MS) {
  let running = false;

  async function tick() {
    // If one check is slow (e.g. a slow database), skip a tick instead of running two at once.
    if (running) return;
    running = true;
    try {
      await checkPomodoroSessions(new Date());
    } catch (error) {
      console.error(`[pomodoro-ticker] ${error.message}`);
    }
    try {
      await sendDaySummaries(new Date());
    } catch (error) {
      console.error(`[pomodoro-ticker] day summary: ${error.message}`);
    } finally {
      running = false;
    }
  }

  const timer = setInterval(tick, intervalMs);
  return () => clearInterval(timer);
}
