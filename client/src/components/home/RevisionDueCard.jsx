// Home: "3 topics to revise today" → opens the Revise tab. Hidden when nothing is due
// (and while loading / on errors: it's a reminder, not essential).
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { HStack } from '@astryxdesign/core/HStack';
import { StackItem } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { getRevisionsToday } from '../../api/revisions.js';
import { usePolledData } from '../../hooks/usePolledData.js';
import { todayIst } from '../../utils/format.js';
import Icon from '../ui/Icon.jsx';

export default function RevisionDueCard() {
  const { data } = usePolledData(getRevisionsToday, { intervalMs: 300000, cacheKey: `revisions:today:${todayIst()}` });
  const due = data?.due ?? [];
  if (due.length === 0) return null;
  const late = due.filter((r) => r.daysLate > 0).length;

  const title = `${due.length === 1 ? '1 topic' : `${due.length} topics`} to revise today`;
  const note = late ? `${late} from earlier days · tap to start` : 'A few minutes each keeps them fresh';

  return (
    <ClickableCard href="/revise" label={`${title}. ${note}`} data-testid="revision-due-card">
      <HStack gap={3} vAlign="center">
        <Icon name="revise" className="h-6 w-6 shrink-0 text-(--color-icon-accent)" />
        <StackItem size="fill">
          <Text weight="semibold" display="block">
            {title}
          </Text>
          <Text color="secondary" display="block">
            {note}
          </Text>
        </StackItem>
        <Icon name="chevron" className="h-5 w-5 shrink-0 text-(--color-icon-secondary)" />
      </HStack>
    </ClickableCard>
  );
}
