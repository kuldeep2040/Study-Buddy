// Pure display helpers (no React). Times are shown in India time (Asia/Kolkata).

/** Must match AUTO_STOP_HOURS on the server. Only used for UI hints. */
export const AUTO_STOP_HOURS = 4;

/** Milliseconds → stopwatch text: "0:25:09", "1:05:00". */
export function formatClock(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return `${hours}:${pad(minutes)}:${pad(seconds)}`;
}

/** Minutes → "1h 25m", "25m", "<1m" (for a few seconds), "0m". */
export function formatDuration(minutes) {
  if (minutes > 0 && minutes < 1) return '<1m';
  const total = Math.max(0, Math.round(minutes || 0));
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  if (hours === 0) return `${mins}m`;
  return mins === 0 ? `${hours}h` : `${hours}h ${mins}m`;
}

const timeFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

/** ISO date string or Date → "4:05 pm" (India time). */
export function formatTime(value) {
  return timeFormatter.format(new Date(value));
}

// 'en-CA' formats dates as YYYY-MM-DD, which is exactly the shape the server uses.
const istDateFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });

/** ISO date string or Date → its calendar day in India, e.g. "2026-11-06". */
export function istDateString(value) {
  return istDateFormatter.format(new Date(value));
}

/** Today's date in India, 'YYYY-MM-DD'. */
export function todayIst() {
  return istDateString(new Date());
}

/** Calendar days from today (India) until 'YYYY-MM-DD'. Tomorrow = 1, today = 0, past = negative. */
export function daysUntil(dateString) {
  return Math.round((Date.parse(`${dateString}T00:00:00Z`) - Date.parse(`${todayIst()}T00:00:00Z`)) / 86400000);
}

/** "Good morning/afternoon/evening", based on the hour in India. */
export function greetingForNow(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', hourCycle: 'h23' }).format(now));
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/** "just now", "5 min ago", "2 h ago", "3 days ago" — for messages like boosts. */
export function timeAgo(value, now = Date.now()) {
  const minutes = Math.floor((now - new Date(value).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

const shortDateFormatter = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

/** 'YYYY-MM-DD' → "today", "tomorrow", "yesterday" or "Tue, 17 Dec" (for revision dates). */
export function friendlyDay(dateString) {
  const days = daysUntil(dateString);
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days === -1) return 'yesterday';
  // The date string IS the India calendar day, so format it as a plain (UTC) date — no shifting.
  return shortDateFormatter.format(new Date(`${dateString}T00:00:00Z`));
}

const longDateFormatter = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** Exam dates: 'YYYY-MM-DD' → "Sun, 24 Jan 2027" (with the year: exams can be months away). */
export function examDateLabel(dateString) {
  // Built from parts: the Indian format would write "24 Jan, 2027" (comma before the year).
  const parts = Object.fromEntries(longDateFormatter.formatToParts(new Date(`${dateString}T00:00:00Z`)).map((p) => [p.type, p.value]));
  return `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year}`;
}

/** An exam's daysLeft → "41 days", "tomorrow", "today", "done". */
export function examDaysLabel(daysLeft) {
  if (daysLeft < 0) return 'done';
  if (daysLeft === 0) return 'today';
  if (daysLeft === 1) return 'tomorrow';
  return `${daysLeft} days`;
}
