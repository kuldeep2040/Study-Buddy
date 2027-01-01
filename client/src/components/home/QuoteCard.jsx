// The quote on the student Home. A new one every morning, afternoon, evening and night
// (IST, see utils/quoteOfTheDay.js), English and Hindi mixed through the day.
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useNow } from '../../hooks/useNow.js';
import { currentQuote } from '../../utils/quoteOfTheDay.js';

export default function QuoteCard() {
  // Re-checks once a minute, so the quote switches by itself when the next part of the day starts.
  const now = useNow(60 * 1000);
  const quote = currentQuote(now);

  return (
    <VStack as="figure" gap={2} data-testid="quote-card" data-slot={quote.slot.key}>
      <blockquote lang={quote.lang}>
        <Text type="large" as="p" display="block" textWrap="pretty">
          {quote.text}
        </Text>
      </blockquote>
      <HStack as="figcaption" gap={4} justify="between" wrap="wrap">
        <Text type="supporting" color="secondary" lang={quote.lang}>
          {quote.author && `— ${quote.author}`}
        </Text>
        <Text type="supporting" color="secondary">
          {quote.slot.label}
        </Text>
      </HStack>
    </VStack>
  );
}
