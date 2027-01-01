// Streak line (Home, and the supporter's "Today" card). `streak` comes from liveStreak(), so it
// updates the moment today's study time reaches the bar (half the daily goal).
//   no streak        → "Start a streak today" (student) / "No streak yet" (supporter)
//   today counts     → "5-day streak ✓"
//   today not yet    → "5-day streak · 45m more today"  (the streak isn't lost until midnight)
import { formatDuration } from '../../utils/format.js';
import Icon from '../ui/Icon.jsx';

export default function StreakChip({ streak, forSupporter = false }) {
  if (!streak) return null;
  const { current, todayCounts, minutesToGo, qualifyMinutes } = streak;
  const rule = `A day counts when at least ${formatDuration(qualifyMinutes)} is studied (half the daily goal).`;

  let text;
  if (current === 0) text = forSupporter ? 'No streak yet' : 'Start a streak today';
  else if (todayCounts) text = `${current}-day streak ✓`;
  else text = `${current}-day streak · ${formatDuration(minutesToGo)} more today`;

  return (
    <span data-testid="streak-chip" title={rule} className="inline-flex items-center gap-1 text-sm font-semibold text-(--color-text-warning)">
      <Icon name="flame" className="h-4.5 w-4.5" /> {text}
      <span className="sr-only">. {rule}</span>
    </span>
  );
}
