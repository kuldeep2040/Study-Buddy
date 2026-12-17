// Student Stats (matches the design): this week's total vs last week, daily bars with the goal
// line, tiles, by-subject breakdown — then the full day-by-day History underneath.
// Built from the history API (data we already record) + the streak API. Month = a calendar (MonthCalendar).
import { useMemo, useState } from 'react';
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
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import Icon from '../components/ui/Icon.jsx';
import SegmentedControl from '../components/ui/SegmentedControl.jsx';
import WeekBars from '../components/stats/WeekBars.jsx';
import StatTile from '../components/stats/StatTile.jsx';
import SubjectBreakdown from '../components/stats/SubjectBreakdown.jsx';
import HistoryList from '../components/history/HistoryList.jsx';

const RANGES = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' }
];

/** "↑ 2h 10m more than this point last week" — always encouraging, never shaming. */
function Comparison({ thisWeek, lastWeek }) {
  if (thisWeek === 0 && lastWeek === 0) return <p className="mt-1 text-sm text-muted">Your week starts with your first session. 🚀</p>;
  if (lastWeek === 0) return <p className="mt-1 text-sm font-semibold text-success">↑ More than this point last week. Great start!</p>;
  const diff = thisWeek - lastWeek;
  if (Math.abs(diff) < 1) return <p className="mt-1 text-sm font-semibold text-success">Same pace as last week. Steady! 👏</p>;
  return diff > 0 ? (
    <p className="mt-1 text-sm font-semibold text-success">↑ {formatDuration(diff)} more than this point last week</p>
  ) : (
    <p className="mt-1 text-sm text-muted">{formatDuration(-diff)} behind last week&apos;s pace. One good session catches up! 💪</p>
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
    <div className="space-y-4">
      <div className="flex items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Stats</h1>
        {week && range === 'week' && <span className="text-sm font-medium text-muted">{week.rangeLabel}</span>}
      </div>
      {/* Shown once everything it needs is here (no half-filled card); the rest of the page doesn't wait. */}
      {exams && settings.data && pace && <ExamCountdownCard exams={exams} goalMinutes={goalMinutes} pace={pace} today={todayIst()} />}

      <SegmentedControl label="Range" options={RANGES} value={range} onChange={setRange} size="sm" />

      {range === 'week' && !settingsFailed && (history.status === 'loading' || (history.status === 'ready' && !settings.data)) && (
        <Card className="flex items-center justify-center gap-3 py-12 text-muted">
          <Spinner className="h-5 w-5 text-accent" /> Loading your week…
        </Card>
      )}
      {(history.status === 'error' || settingsFailed) && (
        <Card className="space-y-3 text-center">
          <p className="text-ink-soft">{getErrorMessage(history.status === 'error' ? history.error : settings.error)}</p>
          <Button
            onClick={() => {
              history.refresh();
              settings.refresh();
            }}
          >
            Try again
          </Button>
        </Card>
      )}

      {range === 'month' && settings.data && (
        <MonthCalendar fetchHistory={getMyHistory} cacheKey="history:month" goalMinutes={goalMinutes} exams={exams ?? NO_EXAMS} today={todayIst()} />
      )}

      {range === 'week' && week && settings.data && (
        <>
          <Card data-testid="week-card">
            <p className="text-xs font-semibold tracking-wider text-muted uppercase">Studied this week</p>
            <p className="mt-1 text-3xl font-bold tracking-tight text-ink tabular-nums">{formatDuration(week.totalMinutes)}</p>
            <Comparison thisWeek={week.totalMinutes} lastWeek={week.lastWeekSoFar} />
            <div className="mt-5">
              <WeekBars days={week.days} goalMinutes={goalMinutes} />
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-3">
            {/* A streak tile shows "…" while loading (or if only the streak failed); the rest still works. */}
            <StatTile label="Current streak" value={streak ? streak.current : '…'} unit={streak ? dayUnit(streak.current) : undefined} highlight />
            <StatTile label="Best streak" value={streak ? streak.best : '…'} unit={streak ? dayUnit(streak.best) : undefined} />
            <StatTile label="Daily average" value={formatDuration(week.dailyAverage)} />
            <StatTile label="Goal hit" value={week.goalHitDays} unit={`of ${week.elapsedDays} ${week.elapsedDays === 1 ? 'day' : 'days'}`} />
          </div>

          {streak && (
            <p className="flex gap-2 px-1 text-sm text-muted" data-testid="streak-rule">
              <span aria-hidden="true">🔥</span>
              <span>
                A day counts for your streak when you study at least {formatDuration(streak.qualifyMinutes)} (half your daily goal).
                {streak.todayCounts ? ' Today already counts. Nice! ✓' : ' Today counts once you get there, and your streak is safe until midnight.'}
              </span>
            </p>
          )}

          <SubjectBreakdown subjects={week.subjects} />

          <p className="flex gap-2 px-1 text-sm text-muted">
            <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Your supporters can see these numbers, your streak, your exams and your history, including the month calendar (read-only). A weekly Telegram summary is coming soon.</span>
          </p>
        </>
      )}

      <section className="space-y-3 pt-2" aria-label="History">
        <h2 className="px-1 text-lg font-bold text-ink">History</h2>
        {/* getMyHistory is a stable module function, so HistoryList won't reload in a loop */}
        <HistoryList
          fetchPage={getMyHistory}
          refreshKey={history.receivedAt} // re-checked together with the week (every 2 min / when you come back)
          emptyText="No sessions yet. Your history starts with your first Start! 🚀"
        />
      </section>
    </div>
  );
}
