// "Send a boost": the supporter picks a ready-made message or writes their own (max 120 chars).
// `onClose` folds the card away again. It shows up on the student's Home screen. Limit: BOOST_DAILY_LIMIT per day per student.
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { sendBoost } from '../../api/supporter.js';
import { getErrorMessage } from '../../api/client.js';
import { BOOST_PRESETS, BOOST_MAX_LENGTH } from '../../utils/boostPresets.js';
import { todayIst } from '../../utils/format.js';
import FormMessage from '../ui/FormMessage.jsx';
import Icon from '../ui/Icon.jsx';

const CUSTOM = 'custom';

export default function SendBoostCard({ studentId, studentName, boosts = { sentToday: 0, dailyLimit: 10 }, onSent, onClose }) {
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

  const chip = (key, label, icon) => (
    <Button
      key={key}
      size="sm"
      variant={choice === key ? 'chip-on' : 'chip'}
      aria-pressed={choice === key}
      isDisabled={limitReached}
      onClick={() => pick(key)}
      icon={icon}
      label={label}
    />
  );

  return (
    <Card data-testid="send-boost-card">
      <form onSubmit={send}>
        <VStack gap={4}>
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <Heading level={2}>Send a boost</Heading>
              <span className="shrink-0 text-sm text-(--color-text-secondary)" data-testid="boosts-left">
                {remaining} left today
              </span>
            </div>
            <p className="text-(--color-text-secondary)">A quick note of encouragement. {studentName} sees it on their Home screen and can reply.</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {Object.entries(BOOST_PRESETS).map(([key, label]) => chip(key, label))}
            {chip(CUSTOM, 'Write your own', <Icon name="pencil" className="h-5 w-5" />)}
          </div>

          {choice === CUSTOM && (
            <TextInput
              label="Your message"
              description={`${text.length}/${BOOST_MAX_LENGTH}`}
              value={text}
              maxLength={BOOST_MAX_LENGTH}
              placeholder="e.g. All the best for the mock test!"
              onChange={setText}
              hasAutoFocus
            />
          )}

          <FormMessage text={error} />
          <FormMessage tone="success" text={sent && `Sent “${sent.text}” 💪 ${studentName} will see it in the app.`} />
          {limitReached && !error && (
            <p className="text-(--color-text-secondary)">You&apos;ve sent {boosts.dailyLimit} boosts today. You can send more tomorrow 🙂</p>
          )}

          <div className="flex gap-2">
            <Button type="submit" variant="primary" className="min-w-0 flex-1 h-auto! min-h-11 py-2! [&_span]:whitespace-normal!" isLoading={sending} isDisabled={!canSend} label={`Send to ${studentName}`} />
            <Button onClick={onClose} label="Close" />
          </div>
        </VStack>
      </form>
    </Card>
  );
}
