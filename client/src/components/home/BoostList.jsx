// Boosts from supporters on the student Home: "💪 Didi: Keep going!" with ❤️ Thanks and ✕.
// Shows 3 at first; "Show N more" reveals the rest that were loaded.
import { useState } from 'react';
import { timeAgo } from '../../utils/format.js';

const FIRST_VISIBLE = 3;

export default function BoostList({ boosts, total, onThank, onDismiss }) {
  const [expanded, setExpanded] = useState(false);
  if (!boosts.length) return null;

  const visible = expanded ? boosts : boosts.slice(0, FIRST_VISIBLE);
  const hiddenHere = boosts.length - visible.length; // loaded but folded away
  const olderOnServer = total - boosts.length; // only the newest 10 are loaded

  return (
    <section className="space-y-2" aria-label="Boosts from your supporters" data-testid="boost-list">
      {visible.map((boost) => (
        <div key={boost.id} className="flex items-start gap-3 rounded-3xl bg-highlight-soft p-4 ring-1 ring-highlight/30" data-testid="boost-item">
          <span className="text-2xl leading-none" aria-hidden="true">
            💪
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-muted">
              Boost from {boost.supporterName} · {timeAgo(boost.createdAt)}
            </p>
            <p className="mt-0.5 font-semibold wrap-break-word text-ink">{boost.text}</p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => onThank(boost.id)}
                className="flex min-h-11 items-center rounded-2xl bg-surface px-4 text-sm font-semibold text-ink shadow-sm hover:bg-surface-2"
              >
                ❤️ Thanks
              </button>
              <button
                type="button"
                onClick={() => onDismiss(boost.id)}
                aria-label={`Hide boost from ${boost.supporterName}`}
                className="min-h-11 rounded-2xl px-3 text-sm font-medium text-muted hover:bg-surface"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      ))}
      {hiddenHere > 0 && (
        <button type="button" onClick={() => setExpanded(true)} className="min-h-11 w-full rounded-2xl text-sm font-semibold text-accent hover:bg-surface">
          Show {hiddenHere} more
        </button>
      )}
      {expanded && olderOnServer > 0 && (
        <p className="px-1 text-center text-xs text-muted">
          +{olderOnServer} older {olderOnServer === 1 ? 'boost' : 'boosts'} (they show up as you clear these)
        </p>
      )}
    </section>
  );
}
