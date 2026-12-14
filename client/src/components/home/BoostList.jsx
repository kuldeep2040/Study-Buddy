// Boosts from supporters on the student Home: "💪 Didi: Keep going!" with a reply row —
// ❤️ Thanks · 👍 Okay · ✏️ Reply (own words, ≤120) — and ✕ (top-right corner) to just hide it. One reply per boost;
// the supporter sees it in the app and on Telegram. Shows 3 at first; "Show N more" reveals the rest.
import { useState } from 'react';
import { getErrorMessage } from '../../api/client.js';
import { BOOST_MAX_LENGTH, BOOST_REPLIES } from '../../utils/boostPresets.js';
import { timeAgo } from '../../utils/format.js';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import TextField from '../ui/TextField.jsx';

const FIRST_VISIBLE = 3;
const pill = 'flex min-h-11 items-center rounded-2xl bg-surface px-3.5 text-sm font-semibold text-ink shadow-sm hover:bg-surface-2';

function BoostItem({ boost, onReply, onDismiss }) {
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function sendOwn(event) {
    event.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    setError('');
    try {
      await onReply(boost, { text: text.trim() }); // on success the boost disappears
    } catch (err) {
      setError(getErrorMessage(err));
      setSending(false);
    }
  }

  return (
    <div className="relative flex items-start gap-3 rounded-3xl bg-highlight-soft p-4 ring-1 ring-highlight/30" data-testid="boost-item">
      {/* ✕ sits in the top-right corner, so it never wraps onto its own line on a narrow phone. */}
      <button
        type="button"
        onClick={() => onDismiss(boost.id)}
        disabled={sending}
        aria-label={`Hide boost from ${boost.supporterName}`}
        className="absolute top-1 right-1 flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-surface disabled:opacity-50"
        data-testid="boost-dismiss"
      >
        ✕
      </button>
      <span className="text-2xl leading-none" aria-hidden="true">
        💪
      </span>
      <div className="min-w-0 flex-1">
        <p className="pr-8 text-xs font-semibold text-muted">
          Boost from {boost.supporterName} · {timeAgo(boost.createdAt)}
        </p>
        <p className="mt-0.5 pr-8 font-semibold wrap-break-word text-ink">{boost.text}</p>

        {writing ? (
          <form onSubmit={sendOwn} className="mt-3 space-y-2" data-testid="boost-reply-form">
            <TextField
              label={`Your reply to ${boost.supporterName}`}
              value={text}
              maxLength={BOOST_MAX_LENGTH}
              placeholder="e.g. Starting Physics in 10 min!"
              hint={`${text.length}/${BOOST_MAX_LENGTH}`}
              onChange={(event) => setText(event.target.value)}
              autoFocus
            />
            <Alert tone="error">{error}</Alert>
            <div className="flex gap-2">
              <Button type="submit" className="flex-1" loading={sending} disabled={!text.trim()}>
                Send reply
              </Button>
              <Button type="button" variant="secondary" disabled={sending} onClick={() => setWriting(false)}>
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <div className="mt-2 flex flex-wrap gap-2" aria-label={`Reply to ${boost.supporterName}`}>
            {Object.entries(BOOST_REPLIES).map(([key, label]) => (
              <button key={key} type="button" className={pill} onClick={() => onReply(boost, { reply: key })}>
                {label}
              </button>
            ))}
            <button type="button" className={pill} onClick={() => setWriting(true)}>
              ✏️ Reply
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function BoostList({ boosts, total, replied, onReply, onDismiss }) {
  const [expanded, setExpanded] = useState(false);
  if (!boosts.length && !replied) return null;

  const visible = expanded ? boosts : boosts.slice(0, FIRST_VISIBLE);
  const hiddenHere = boosts.length - visible.length; // loaded but folded away
  const olderOnServer = total - boosts.length; // only the newest 10 are loaded

  return (
    <section className="space-y-2" aria-label="Boosts from your supporters" data-testid="boost-list">
      {replied && (
        <Alert tone="success">
          Sent “{replied.text}” to {replied.name} ✓
        </Alert>
      )}
      {visible.map((boost) => (
        <BoostItem key={boost.id} boost={boost} onReply={onReply} onDismiss={onDismiss} />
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
