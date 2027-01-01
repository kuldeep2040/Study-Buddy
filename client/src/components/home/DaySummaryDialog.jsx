// The 11 PM day summary popup (owner, 2026-12-14): between 23:00 and midnight (India time) Home shows
// how much was studied today, with an encouraging nudge. Texts: utils/daySummary.js (the SAME file the
// server uses for the push notification, so both always say the same thing).
//
// Shown once a day per device (remembered in localStorage with the date), only on Home, never while
// a session is running (it appears after Stop if that's still before midnight), and only if
// Settings → Notifications → "Day summary at 11 PM" is on. Private: supporters never see it.
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { useNow } from '../../hooks/useNow.js';
import { buildDaySummary, isDaySummaryTime, minutesUntilIstMidnight } from '../../utils/daySummary.js';
import { formatDuration, istDateString } from '../../utils/format.js';
import Icon from '../ui/Icon.jsx';
import Popup from '../ui/Popup.jsx';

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

  const open = Boolean(enabled && ready && !running && streak && isDaySummaryTime(nowMs) && seenOn !== today);

  function close() {
    try {
      localStorage.setItem(SEEN_KEY, today);
    } catch {
      /* see readSeen */
    }
    setSeenOn(today);
  }

  if (!open) return null;

  const summary = buildDaySummary({ todayMinutes, goalMinutes, streak, minutesLeftToday: minutesUntilIstMidnight(nowMs) });

  return (
    <Popup open title={summary.title} subtitle="Your day" onClose={close} testId="day-summary" data-kind={summary.kind} aria-describedby="day-summary-body">
      <Text as="p" display="block" id="day-summary-body" textWrap="pretty">
        {summary.body}
      </Text>
      <HStack gap={4} wrap="wrap">
        <Text weight="semibold" hasTabularNumbers>
          Today {formatDuration(todayMinutes)} <Text color="secondary">/ {formatDuration(goalMinutes)} goal</Text>
        </Text>
        {streak.current > 0 && (
          <span className="inline-flex items-center gap-1 font-semibold text-(--color-text-warning)">
            <Icon name="flame" className="h-5 w-5" /> {streak.current}-day streak{streak.todayCounts ? ' ✓' : ''}
          </span>
        )}
      </HStack>
      <Button variant="primary" width="100%" onClick={close} label={summary.canSave ? "Let's do it 💪" : 'Good night 🌙'} />
    </Popup>
  );
}
