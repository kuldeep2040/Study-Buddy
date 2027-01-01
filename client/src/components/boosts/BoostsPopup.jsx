// Behind the bell: the boosts still waiting ("New"), then the earlier ones with the reply the student
// sent. An earlier one without a reply can still be answered. Boosts are kept 30 days after they were
// answered or hidden (server/src/models/Boost.js).
import { useEffect, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { getEarlierBoosts } from '../../api/boosts.js';
import Popup from '../ui/Popup.jsx';
import Spinner from '../ui/Spinner.jsx';
import BoostItem from './BoostItem.jsx';

const PAGE = 20;
const MAX = 300; // the most the server gives

function useEarlierBoosts(changes) {
  const [limit, setLimit] = useState(PAGE);
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState({ status: 'loading', boosts: [], hasMore: false });
  useEffect(() => {
    const controller = new AbortController();
    getEarlierBoosts(limit, { signal: controller.signal })
      .then((data) => setState({ status: 'ready', ...data }))
      .catch(() => !controller.signal.aborted && setState((current) => ({ ...current, status: 'error' })));
    return () => controller.abort();
  }, [limit, retry, changes]);
  return {
    ...state,
    hasMore: state.hasMore && limit < MAX,
    loadingMore: state.status === 'ready' && state.boosts.length < limit && state.hasMore,
    showOlder: () => setLimit((n) => Math.min(n + PAGE, MAX)),
    tryAgain: () => {
      setState((current) => ({ ...current, status: 'loading' }));
      setRetry((n) => n + 1);
    },
  };
}

function Section({ title, testId, children }) {
  return (
    <section data-testid={testId} aria-label={title}>
      <Heading level={3}>{title}</Heading>
      <ul className="divide-y divide-(--color-border)">{children}</ul>
    </section>
  );
}

export default function BoostsPopup({ inbox, onClose }) {
  const { boosts, total, handled, replied, reply, dismiss, sentReplies, changes } = inbox;
  const earlier = useEarlierBoosts(changes);
  // Just answered or hidden: shown here at once, without waiting for the server's list.
  const notListedYet = handled.filter((boost) => !earlier.boosts.some((b) => b.id === boost.id));
  const earlierBoosts = [...notListedYet, ...earlier.boosts].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const moreWaiting = total - boosts.length; // only the newest 10 are loaded
  const isEmpty = earlier.status === 'ready' && !boosts.length && !earlierBoosts.length;

  return (
    <Popup open title="Boosts for you" onClose={onClose} testId="boosts-popup">
      {replied && <Banner role="status" status="success" title={`Sent “${replied.text}” to ${replied.name} ✓`} />}
      {boosts.length > 0 && (
        <Section title="New" testId="boosts-new">
          {boosts.map((boost) => (
            <BoostItem key={boost.id} boost={boost} onReply={reply} onDismiss={dismiss} isNew />
          ))}
        </Section>
      )}
      {moreWaiting > 0 && (
        <Text type="supporting" color="secondary" as="p" display="block" justify="center">
          +{moreWaiting} older {moreWaiting === 1 ? 'boost' : 'boosts'} (they show up as you clear these)
        </Text>
      )}
      {earlierBoosts.length > 0 && (
        <Section title="Earlier" testId="boosts-earlier">
          {earlierBoosts.map((boost) => (
            <BoostItem key={boost.id} boost={boost} sentReply={boost.reply ?? sentReplies[boost.id]} onReply={reply} />
          ))}
        </Section>
      )}
      {earlier.hasMore && <Button variant="ghost" width="100%" onClick={earlier.showOlder} isLoading={earlier.loadingMore} label="Show older" />}
      {earlier.status === 'loading' && (
        <div role="status" aria-label="Loading" className="flex justify-center py-4 text-(--color-icon-accent)">
          <Spinner />
        </div>
      )}
      {earlier.status === 'error' && (
        <VStack gap={2} hAlign="start">
          <Text color="secondary">Could not load your earlier boosts.</Text>
          <Button onClick={earlier.tryAgain} label="Try again" />
        </VStack>
      )}
      {isEmpty && (
        <Text as="p" display="block" color="secondary" textWrap="pretty">
          No boosts yet. When a supporter sends you one, it shows up here.
        </Text>
      )}
      {earlierBoosts.length > 0 && (
        <Text type="supporting" color="secondary" as="p" display="block">
          Earlier boosts are kept for 30 days.
        </Text>
      )}
    </Popup>
  );
}
