// "By subject": one stacked bar + a row per subject (colour dot, time, % of the week).
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { formatDuration } from '../../utils/format.js';
import { subjectColor } from '../../utils/subjectColors.js';

export default function SubjectBreakdown({ subjects, emptyText = 'No study time yet this week. Your subjects will show up here.' }) {
  return (
    <Card>
      <VStack gap={3}>
        <Heading level={2}>By subject</Heading>
        {subjects.length === 0 ? (
          <Text as="p" display="block" color="secondary" textWrap="pretty">
            {emptyText}
          </Text>
        ) : (
          <>
            <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
              {subjects.map((s) => (
                // at least 1: shares that add up to less than 1 wouldn't fill the bar
                <div key={s.subject} style={{ flexGrow: Math.max(1, s.minutes), backgroundColor: subjectColor(s.subject) }} />
              ))}
            </div>
            <ul className="-mb-2 divide-y divide-(--color-border)">
              {subjects.map((s) => (
                <li key={s.subject} className="flex min-h-12 items-center gap-3 py-2">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: subjectColor(s.subject) }} aria-hidden="true" />
                  <span className="min-w-0 flex-1 font-semibold wrap-break-word">{s.subject}</span>
                  <span className="font-semibold tabular-nums">{formatDuration(s.minutes)}</span>
                  <span className="w-11 text-right text-(--color-text-secondary) tabular-nums">{s.percent}%</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </VStack>
    </Card>
  );
}
