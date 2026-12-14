// The 11 PM day summary popup (owner, 2026-12-14): between 23:00 and midnight (India time) Home shows
// how much was studied today, with an encouraging nudge. Texts: utils/daySummary.js (the SAME file the
// server uses for the push notification, so both always say the same thing).
//
// Shown once a day per device (remembered in localStorage with the date), only on Home, never while
// a session is running (it appears after Stop if that's still before midnight), and only if
// Settings → Notifications → "Day summary at 11 PM" is on. Private: supporters never see it.
import { useEffect, useRef, useState } from 'react';
import { useNow } from '../../hooks/useNow.js';
import { buildDaySummary, isDaySummaryTime, minutesUntilIstMidnight } from '../../utils/daySummary.js';
import { formatDuration, istDateString } from '../../utils/format.js';
import Button from '../ui/Button.jsx';

const SEEN_KEY = 'studybuddy:daySummarySeen';

function readSeen() {
  try {
    return localStorage.getItem(SEEN_KEY);
  } catch {
    return null; // private mode / storage blocked: the popup may show again on reload, that's fine
  }
}

/**
 * @param enabled       settings.nightSummaryEnabled
 * @param ready         today's sessions and the streak are loaded
 * @param running       a session is running (or paused / on a break)
 * @param streak        liveStreak() result (includes today the moment it counts)
 * @param clockOffsetMs server time − phone time, so a wrong phone clock doesn't change the hour
 */
export default function DaySummaryDialog({ enabled, ready, running, todayMinutes, goalMinutes, streak, clockOffsetMs }) {
  // Checking twice a minute is plenty for "is it 11 PM yet?".
  const nowMs = useNow(30000) + clockOffsetMs;
  const today = istDateString(nowMs);
  const [seenOn, setSeenOn] = useState(readSeen);
  const buttonRef = useRef(null);

  const open = Boolean(enabled && ready && !running && streak && isDaySummaryTime(nowMs) && seenOn !== today);

  function close() {
    try {
      localStorage.setItem(SEEN_KEY, today);
    } catch {
      /* see readSeen */
    }
    setSeenOn(today);
  }

  // Keyboard: focus the button when it opens, Escape closes it.
  useEffect(() => {
    if (!open) return undefined;
    buttonRef.current?.focus();
    const onKey = (event) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // close() only uses `today`, which is part of the render that opened it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const summary = buildDaySummary({ todayMinutes, goalMinutes, streak, minutesLeftToday: minutesUntilIstMidnight(nowMs) });

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:items-center" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="day-summary-title"
        aria-describedby="day-summary-body"
        data-testid="day-summary"
        data-kind={summary.kind}
        className="w-full max-w-sm rounded-3xl bg-surface p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="text-xs font-semibold tracking-wider text-muted uppercase">Your day</p>
        <h2 id="day-summary-title" className="mt-1 text-xl font-bold tracking-tight text-ink">
          {summary.title}
        </h2>
        <p id="day-summary-body" className="mt-2 text-ink-soft">
          {summary.body}
        </p>

        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <span className="rounded-full bg-surface-2 px-3 py-1 font-semibold text-ink tabular-nums">
            Today {formatDuration(todayMinutes)} <span className="font-medium text-muted">/ {formatDuration(goalMinutes)} goal</span>
          </span>
          {streak.current > 0 && (
            <span className="rounded-full bg-highlight-soft px-3 py-1 font-semibold text-highlight">
              🔥 {streak.current}-day streak{streak.todayCounts ? ' ✓' : ''}
            </span>
          )}
        </div>

        <Button ref={buttonRef} className="mt-5 w-full" onClick={close}>
          {summary.canSave ? "Let's do it 💪" : 'Good night 🌙'}
        </Button>
      </div>
    </div>
  );
}
