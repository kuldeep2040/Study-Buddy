// The quote card on the student Home. A new quote every morning, afternoon, evening and night
// (IST, see utils/quoteOfTheDay.js), English and Hindi mixed through the day.
import { useNow } from '../../hooks/useNow.js';
import { currentQuote } from '../../utils/quoteOfTheDay.js';

export default function QuoteCard() {
  // Re-checks once a minute, so the card switches by itself when the next part of the day starts.
  const now = useNow(60 * 1000);
  const quote = currentQuote(now);

  return (
    <figure
      className="flex items-start gap-3 rounded-3xl bg-surface p-4 shadow-sm shadow-black/[0.04]"
      data-testid="quote-card"
      data-slot={quote.slot.key}
    >
      <span className="text-2xl leading-none" aria-hidden="true">
        💬
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">{quote.slot.label}</p>
        <blockquote lang={quote.lang} className="mt-1 text-[15px] leading-relaxed text-ink">
          {quote.text}
        </blockquote>
        {quote.author && (
          <figcaption lang={quote.lang} className="mt-1 text-sm text-muted">
            — {quote.author}
          </figcaption>
        )}
      </div>
    </figure>
  );
}
