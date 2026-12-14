// Four tiles over the (filtered) tests: last test (+ change vs the one before), best, average of
// the last 5, and how many. Encouraging: a lower score shows a neutral "−3", never red.
import { formatPercent } from '../../utils/mockTests.js';
import StatTile from '../stats/StatTile.jsx';

function changeText(change) {
  if (change === null) return undefined;
  if (change > 0) return `↑ ${change}`;
  if (change < 0) return `− ${Math.abs(change)}`;
  return '= same';
}

export default function TestSummary({ summary }) {
  return (
    <div className="grid grid-cols-2 gap-3" data-testid="test-summary">
      <StatTile label="Last test" value={formatPercent(summary.last.percent)} unit={changeText(summary.change)} highlight />
      <StatTile label="Best" value={formatPercent(summary.best.percent)} />
      <StatTile label={summary.averageOf === 5 ? 'Average of last 5' : 'Average'} value={formatPercent(summary.average)} />
      <StatTile label="Tests taken" value={summary.count} />
    </div>
  );
}
