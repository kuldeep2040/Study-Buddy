// "Quote of the day" on the student Home. Changes at midnight IST (see utils/quoteOfTheDay.js).
import { quoteOfTheDay } from '../../utils/quoteOfTheDay.js';

export default function QuoteCard() {
  // Computed on every render (cheap), so after midnight the next render shows the new quote.
  const quote = quoteOfTheDay();

  return (
    <figure className="flex items-start gap-3 rounded-3xl bg-surface p-4 shadow-sm shadow-black/[0.04]" data-testid="quote-card">
      <span className="text-2xl leading-none" aria-hidden="true">
        💬
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Quote of the day</p>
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
