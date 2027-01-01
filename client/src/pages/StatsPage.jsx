// Student Stats: the next exam (the main tile), then Week = total vs last week, daily
// bars with the goal line, four number tiles, by-subject breakdown. The day-by-day History is underneath.
// Built from the history API (data we already record) + the streak API. Month = a calendar (MonthCalendar).
import { useMemo, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { getMyHistory } from '../api/history.js';
import { getSettings } from '../api/settings.js';
import { getStreak } from '../api/stats.js';
import { listExams } from '../api/exams.js';
import { recentDailyAverage } from '../utils/examCountdown.js';
import ExamCountdownCard from '../components/stats/ExamCountdownCard.jsx';
import MonthCalendar from '../components/stats/MonthCalendar.jsx';
import { usePolledData } from '../hooks/usePolledData.js';
import { useWeekHistory } from '../hooks/useWeekHistory.js';
import { getErrorMessage } from '../api/client.js';
import { formatDuration, todayIst } from '../utils/format.js';
import { buildWeekStats } from '../utils/week.js';
import { dayUnit } from '../utils/streak.js';
import Spinner from '../components/ui/Spinner.jsx';
import Icon from '../components/ui/Icon.jsx';
import WeekBars from '../components/stats/WeekBars.jsx';
import StatTile from '../components/stats/StatTile.jsx';
import SubjectBreakdown from '../components/stats/SubjectBreakdown.jsx';
import HistoryList from '../components/history/HistoryList.jsx';

const RANGES = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' }
];

const GOOD_NEWS = 'font-semibold text-(--color-text-accent)';

/** "↑ 2h 10m more than this point last week" — always encouraging, never shaming. */
function Comparison({ thisWeek, lastWeek }) {
  if (thisWeek === 0 && lastWeek === 0) return <p className="text-(--color-text-secondary)">Your week starts with your first session. 🚀</p>;
  if (lastWeek === 0) return <p className={GOOD_NEWS}>↑ More than this point last week. Great start!</p>;
  const diff = thisWeek - lastWeek;
  if (Math.abs(diff) < 1) return <p className={GOOD_NEWS}>Same pace as last week. Steady! 👏</p>;
  return diff > 0 ? (
    <p className={GOOD_NEWS}>↑ {formatDuration(diff)} more than this point last week</p>
  ) : (
    <p className="text-(--color-text-secondary)">{formatDuration(-diff)} behind last week&apos;s pace. One good session catches up! 💪</p>
  );
}

const NO_EXAMS = []; // stable empty list while the exams load

// Stable (outside the component), as usePolledData needs: the 7 days before today.
const fetchLastSevenDays = ({ signal }) => getMyHistory({ days: 7, before: todayIst(), signal });

export default function StatsPage() {
  const [range, setRange] = useState('week');
  const istDay = todayIst(); // in the cache keys: these answers change at midnight
  const history = useWeekHistory(getMyHistory, 'history:week');
  const settings = usePolledData(getSettings, { intervalMs: 300000, cacheKey: `settings:${istDay}` });
  const streak = usePolledData(getStreak, { intervalMs: 120000, cacheKey: `streak:${istDay}` }).data;
  const exams = usePolledData(listExams, { intervalMs: 300000, cacheKey: `exams:${istDay}` }).data;
  // The last 7 FULL days (today isn't over), for the countdown's pace check.
  const recent = usePolledData(fetchLastSevenDays, { intervalMs: 600000, cacheKey: `history:recent:${istDay}` }).data;
  const pace = useMemo(
    () => (recent ? recentDailyAverage(recent.days, { today: todayIst(), hasOlderHistory: recent.nextBefore !== null }) : null),
    [recent],
  );
  const goalMinutes = settings.data?.dailyGoalMinutes ?? 0;
  // Settings couldn't load (and nothing to show yet): an error with "Try again", never endless "Loading…".
  const settingsFailed = settings.status === 'error' && !settings.data;

  const week = useMemo(
    () => (history.data ? buildWeekStats(history.data.days, { today: todayIst(), goalMinutes }) : null),
    [history.data, goalMinutes],
  );

  return (
    <VStack gap={4}>
      <div className="flex items-baseline justify-between gap-2">
        <Heading level={1}>Stats</Heading>
        {week && range === 'week' && (
          <Text type="supporting" color="secondary">
            {week.rangeLabel}
          </Text>
        )}
      </div>
      {/* Shown once everything it needs is here (no half-filled card); the rest of the page doesn't wait. */}
      {exams && settings.data && pace && <ExamCountdownCard exams={exams} goalMinutes={goalMinutes} pace={pace} today={todayIst()} />}

      <SegmentedControl label="Range" layout="fill" value={range} onChange={setRange}>
        {RANGES.map((option) => (
          <SegmentedControlItem key={option.value} value={option.value} label={option.label} />
        ))}
      </SegmentedControl>

      {range === 'week' && !settingsFailed && (history.status === 'loading' || (history.status === 'ready' && !settings.data)) && (
        <Card>
          {/* About as tall as the loaded card, so the page doesn't jump */}
          <p className="flex min-h-72 items-center justify-center gap-3 text-(--color-text-secondary)">
            <Spinner className="h-5 w-5 text-(--color-icon-accent)" /> Loading your week…
          </p>
        </Card>
      )}
      {(history.status === 'error' || settingsFailed) && (
        <Card>
          <VStack gap={3} hAlign="start">
            <p>{getErrorMessage(history.status === 'error' ? history.error : settings.error)}</p>
            <Button
              variant="primary"
              label="Try again"
              onClick={() => {
                history.refresh();
                settings.refresh();
              }}
            />
          </VStack>
        </Card>
      )}

      {range === 'month' && settings.data && (
        <MonthCalendar fetchHistory={getMyHistory} cacheKey="history:month" goalMinutes={goalMinutes} exams={exams ?? NO_EXAMS} today={todayIst()} />
      )}

      {range === 'week' && week && settings.data && (
        <>
          <Card data-testid="week-card">
            <VStack gap={1}>
              <Text type="supporting" color="secondary">
                Studied this week
              </Text>
              <Text type="display-2" hasTabularNumbers>
                {formatDuration(week.totalMinutes)}
              </Text>
              <Comparison thisWeek={week.totalMinutes} lastWeek={week.lastWeekSoFar} />
              <div className="mt-3">
                <WeekBars days={week.days} goalMinutes={goalMinutes} />
              </div>
            </VStack>
          </Card>

          <div className="grid grid-cols-2 gap-2">
            {/* A streak tile shows "…" while loading (or if only the streak failed); the rest still works. */}
            <StatTile label="Current streak" value={streak ? streak.current : '…'} unit={streak ? dayUnit(streak.current) : undefined} />
            <StatTile label="Best streak" value={streak ? streak.best : '…'} unit={streak ? dayUnit(streak.best) : undefined} />
            <StatTile label="Daily average" value={formatDuration(week.dailyAverage)} />
            <StatTile label="Goal hit" value={week.goalHitDays} unit={`of ${week.elapsedDays} ${week.elapsedDays === 1 ? 'day' : 'days'}`} />
          </div>

          {streak && (
            <p className="flex gap-2 text-sm text-(--color-text-secondary)" data-testid="streak-rule">
              <Icon name="flame" className="h-5 w-5 shrink-0" />
              <span>
                A day counts for your streak when you study at least {formatDuration(streak.qualifyMinutes)} (half your daily goal).
                {streak.todayCounts ? ' Today already counts. Nice! ✓' : ' Today counts once you get there, and your streak is safe until midnight.'}
              </span>
            </p>
          )}

          <SubjectBreakdown subjects={week.subjects} />

          <p className="flex gap-2 text-sm text-(--color-text-secondary)">
            <Icon name="info" className="h-5 w-5 shrink-0" />
            <span>Your supporters can see these numbers, your streak, your exams and your history, including the month calendar (read-only). A weekly Telegram summary is coming soon.</span>
          </p>
        </>
      )}

      <VStack as="section" gap={3} className="mt-2" aria-label="History">
        <Heading level={2}>History</Heading>
        {/* getMyHistory is a stable module function, so HistoryList won't reload in a loop */}
        <HistoryList
          fetchPage={getMyHistory}
          refreshKey={history.receivedAt} // re-checked together with the week (every 2 min / when you come back)
          emptyText="No sessions yet. Your history starts with your first Start! 🚀"
        />
      </VStack>
    </VStack>
  );
}
