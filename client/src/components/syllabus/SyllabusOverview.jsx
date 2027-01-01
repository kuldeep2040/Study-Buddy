// The main tile: overall progress ("18 of 54 chapters done", or questions for
// DSA), then how many are in each status. For the student those four numbers are also the filter:
// tap one to see only those chapters, tap it again to see all. For a supporter they're plain numbers.
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { CHAPTER_STATUSES, COUNT_FIELD, percentDone } from '../../utils/syllabus.js';
import Icon from '../ui/Icon.jsx';
import SyllabusBar from './SyllabusBar.jsx';

function StatusCount({ status, count, picked }) {
  return (
    <span className="grid w-full gap-0.5 text-left">
      <span className="flex items-center justify-between text-lg leading-6 font-bold tabular-nums">
        {count}
        {picked && <Icon name="close" className="h-4 w-4" />}
      </span>
      <span className="flex items-center gap-1.5 text-sm font-medium">
        {/* on very narrow phones the word needs the room */}
        <Icon name={status.icon} className="h-4 w-4 shrink-0 max-[359px]:hidden" />
        {status.label}
      </span>
    </span>
  );
}

/** `onFilter` (student only) makes the four numbers tappable; `filter` = 'all' or a status value. */
export default function SyllabusOverview({ totals, title = 'Your progress', items = 'chapters', filter = 'all', onFilter }) {
  const percent = percentDone(totals);
  return (
    <Card className="main-tile" data-testid="syllabus-overview">
      <VStack gap={3}>
        <HStack justify="between" vAlign="end" gap={3}>
          <VStack>
            <Heading level={2}>{title}</Heading>
            <Text color="secondary">
              {totals.done} of {totals.total} {items} done{percent === 100 ? ' 🎉' : ''}
              {totals.hidden > 0 && ` · ${totals.hidden} hidden`}
            </Text>
          </VStack>
          <Text type="display-2" hasTabularNumbers>
            {percent}%
          </Text>
        </HStack>
        <SyllabusBar counts={totals} />
        <ul className="grid grid-cols-2 gap-2" aria-label={onFilter && `Show ${items}`}>
          {CHAPTER_STATUSES.map((status) => {
            const count = totals[COUNT_FIELD[status.value]];
            const picked = filter === status.value;
            return (
              <li key={status.value}>
                {onFilter ? (
                  // [&>span>span]: the button centres its text; ours fills the whole tile
                  <Button
                    className={`h-auto! w-full px-3! py-2! [&>span>span]:flex-1 ${picked ? 'rounded-(--radius-element)!' : ''}`}
                    variant={picked ? 'chip-on' : 'secondary'}
                    label={`${status.label}: ${count}`}
                    aria-pressed={picked}
                    data-testid={`filter-${status.value}`}
                    onClick={() => onFilter(picked ? 'all' : status.value)}
                  >
                    <StatusCount status={status} count={count} picked={picked} />
                  </Button>
                ) : (
                  <StatusCount status={status} count={count} />
                )}
              </li>
            );
          })}
        </ul>
      </VStack>
    </Card>
  );
}
