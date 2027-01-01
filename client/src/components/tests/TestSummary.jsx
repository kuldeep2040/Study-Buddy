// The main tile, over the (filtered) tests: the last test (+ change vs the one
// before) set big, then best, average of the last 5, and how many. Encouraging: a lower score shows a
// neutral "− 3", never red.
import { Card } from '@astryxdesign/core/Card';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { formatPercent } from '../../utils/mockTests.js';

function changeText(change) {
  if (change === null) return undefined;
  if (change > 0) return `↑ ${change}`;
  if (change < 0) return `− ${Math.abs(change)}`;
  return '= same';
}

/** One of the three smaller numbers. The label is under the number, but read out first. */
function Figure({ label, value }) {
  return (
    <div className="flex min-w-0 flex-col-reverse justify-end">
      <dt className="text-sm text-(--color-text-secondary)">{label}</dt>
      <dd className="font-(family-name:--font-family-heading) text-lg leading-7 font-bold tracking-tight">{value}</dd>
    </div>
  );
}

export default function TestSummary({ summary }) {
  const change = changeText(summary.change);
  return (
    <Card className="main-tile" data-testid="test-summary">
      <VStack gap={3}>
        <div>
          <p className="text-(--color-text-secondary)">Last test</p>
          <p className="flex items-baseline gap-2.5">
            <Text type="display-2">{formatPercent(summary.last.percent)}</Text>
            {change && <span className="text-base font-semibold">{change}</span>}
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-3 border-t border-(--color-text-primary)/15 pt-3">
          <Figure label="Best" value={formatPercent(summary.best.percent)} />
          <Figure label={summary.averageOf === 5 ? 'Average of last\u00a05' : 'Average'} value={formatPercent(summary.average)} />
          <Figure label="Tests taken" value={summary.count} />
        </dl>
      </VStack>
    </Card>
  );
}
