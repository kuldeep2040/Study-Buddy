// "Send a boost": the supporter picks a ready-made message or writes their own (max 120 chars).
// It shows up on the student's Home screen. Limit: BOOST_DAILY_LIMIT per day per student.
import { useState } from 'react';
import { sendBoost } from '../../api/supporter.js';
import { getErrorMessage } from '../../api/client.js';
import { BOOST_PRESETS, BOOST_MAX_LENGTH } from '../../utils/boostPresets.js';
import { todayIst } from '../../utils/format.js';
import Card from '../ui/Card.jsx';
import Button from '../ui/Button.jsx';
import Alert from '../ui/Alert.jsx';
import TextField from '../ui/TextField.jsx';

const CUSTOM = 'custom';

export default function SendBoostCard({ studentId, studentName, boosts = { sentToday: 0, dailyLimit: 10 }, onSent }) {
  const [choice, setChoice] = useState(null); // a preset key, CUSTOM, or null
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(null); // { text } — for the "Sent!" message
  const [lastSend, setLastSend] = useState(null); // { countAfter, date } — survives picking the next chip
  const [error, setError] = useState('');

  // The page's overview (re-checked every 20s) is the source of truth: it also counts boosts sent
  // from Telegram, and starts again at 0 after midnight. Right after a send, the overview may not
  // include it yet — then we use the server's count from the send itself, until the overview has
  // caught up (its count includes our send) or the day has changed.
  const fromOverview = Math.max(0, boosts.dailyLimit - boosts.sentToday);
  const overviewIsBehind = lastSend && lastSend.date === todayIst() && boosts.sentToday < lastSend.countAfter;
  const remaining = overviewIsBehind ? Math.max(0, boosts.dailyLimit - lastSend.countAfter) : fromOverview;
  const limitReached = remaining <= 0;
  const canSend = !limitReached && (choice === CUSTOM ? text.trim().length > 0 : Boolean(choice));

  function pick(next) {
    setChoice((current) => (current === next ? null : next));
    setSent(null);
    setError('');
  }

  async function send(event) {
    event.preventDefault();
    if (!canSend) return;
    setSending(true);
    setError('');
    try {
      const result = await sendBoost(studentId, choice === CUSTOM ? { text: text.trim() } : { preset: choice });
      setSent({ text: result.boost.text });
      setLastSend({ countAfter: boosts.dailyLimit - result.remainingToday, date: todayIst() });
      setChoice(null);
      setText('');
      onSent?.();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  const chip = (key, label) => (
    <button
      key={key}
      type="button"
      aria-pressed={choice === key}
      disabled={limitReached}
      onClick={() => pick(key)}
      className={`min-h-11 rounded-full px-3.5 text-sm font-semibold ring-1 transition disabled:opacity-50 ${
        choice === key ? 'bg-brand text-white ring-brand' : 'text-ink-soft ring-line hover:bg-surface-2'
      }`}
    >
      {label}
    </button>
  );

  return (
    <Card as="form" onSubmit={send} data-testid="send-boost-card">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-ink">Send a boost</h2>
        <span className="text-xs font-semibold text-muted" data-testid="boosts-left">
          {remaining} left today
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">A quick note of encouragement. {studentName} sees it on their Home screen and can reply.</p>

      <div className="mt-3 flex flex-wrap gap-2">
        {Object.entries(BOOST_PRESETS).map(([key, label]) => chip(key, label))}
        {chip(CUSTOM, '✍️ Write your own')}
      </div>

      {choice === CUSTOM && (
        <TextField
          className="mt-3"
          label="Your message"
          value={text}
          maxLength={BOOST_MAX_LENGTH}
          placeholder="e.g. All the best for the mock test!"
          hint={`${text.length}/${BOOST_MAX_LENGTH}`}
          onChange={(event) => setText(event.target.value)}
          autoFocus
        />
      )}

      <Alert tone="error" className="mt-3">
        {error}
      </Alert>
      {sent && (
        <Alert tone="success" className="mt-3">
          Sent “{sent.text}” 💪 {studentName} will see it in the app.
        </Alert>
      )}
      {limitReached && !error && (
        <p className="mt-3 text-sm text-muted">You&apos;ve sent {boosts.dailyLimit} boosts today. You can send more tomorrow 🙂</p>
      )}

      <Button type="submit" className="mt-3 w-full" loading={sending} disabled={!canSend}>
        Send to {studentName}
      </Button>
    </Card>
  );
}
