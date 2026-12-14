// A boost that just arrived pops up at the top of the screen for a few seconds — above
// everything, including the full-screen timer (z-60 > its z-50), so it's seen mid-session too.
import { useEffect } from 'react';

const SHOW_FOR_MS = 8000;

// ❤️ here = a quick "Thanks" reply; for 👍 Okay or own words, the boost is also in the list on Home.
export default function BoostToast({ boost, onClose, onReply }) {
  useEffect(() => {
    if (!boost) return undefined;
    const id = setTimeout(onClose, SHOW_FOR_MS);
    return () => clearTimeout(id);
  }, [boost, onClose]);

  if (!boost) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-[60] flex justify-center px-4">
      <div
        role="status"
        data-testid="boost-toast"
        className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-3xl bg-surface p-3 pl-4 shadow-lg ring-1 ring-highlight/40"
      >
        <span className="text-2xl leading-none" aria-hidden="true">
          💪
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-muted">Boost from {boost.supporterName}</p>
          <p className="truncate font-semibold text-ink">{boost.text}</p>
        </div>
        <button type="button" onClick={() => onReply(boost, { reply: 'thanks' })} aria-label="Reply thanks" className="min-h-11 shrink-0 rounded-2xl px-3 text-sm font-semibold text-ink hover:bg-surface-2">
          ❤️
        </button>
        <button type="button" onClick={onClose} aria-label="Close" className="min-h-11 shrink-0 rounded-2xl px-2 text-sm text-muted hover:bg-surface-2">
          ✕
        </button>
      </div>
    </div>
  );
}
