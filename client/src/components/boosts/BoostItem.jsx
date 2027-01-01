// One boost in the popup behind the bell. New ones: a reply row (Thanks · Okay · Reply in own words,
// ≤120) and ✕ (top-right corner) to just hide it. Earlier ones: the reply that was sent, or a small
// "Reply" that opens the same row. One reply per boost; the supporter sees it in the app and on Telegram.
import { useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { HStack } from '@astryxdesign/core/HStack';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { getErrorMessage } from '../../api/client.js';
import { BOOST_MAX_LENGTH, BOOST_REPLIES } from '../../utils/boostPresets.js';
import { timeAgo } from '../../utils/format.js';
import Icon from '../ui/Icon.jsx';

// The supporter still gets the text with its emoji; on the button itself it's one of our icons.
const REPLY_ICONS = { thanks: 'heart', okay: 'thumb' };
const withoutEmoji = (text) => text.replace(/^[^\p{L}]+/u, '');
const icon = (name) => <Icon name={name} className="h-5 w-5" />;

/** @param sentReply the reply already sent (text), if any @param isNew still waiting: reply row open, ✕ */
export default function BoostItem({ boost, sentReply, onReply, onDismiss, isNew = false }) {
  const [answering, setAnswering] = useState(isNew);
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
      await onReply(boost, { text: text.trim() }); // on success it shows as answered
    } catch (err) {
      setError(getErrorMessage(err));
      setSending(false);
    }
  }

  return (
    <li className="relative py-3" data-testid="boost-item">
      {/* ✕ sits in the top-right corner, so it never wraps onto its own line on a narrow phone. */}
      {isNew && (
        <IconButton
          className="absolute! top-1 -right-2"
          variant="ghost"
          onClick={() => onDismiss(boost.id)}
          isDisabled={sending}
          label={`Hide boost from ${boost.supporterName}`}
          icon={icon('close')}
          data-testid="boost-dismiss"
        />
      )}
      <VStack gap={3}>
        <div className={isNew ? 'pr-10' : ''}>
          <Text weight="semibold" as="p" display="block" className="wrap-break-word">
            {boost.text}
          </Text>
          <Text type="supporting" color="secondary">
            {boost.supporterName} · {timeAgo(boost.createdAt)}
          </Text>
        </div>

        {sentReply ? (
          <p className="flex gap-2 text-sm" data-testid="boost-sent-reply">
            <Icon name="chat" className="mt-0.5 h-4 w-4 shrink-0 text-(--color-icon-accent)" />
            <span className="min-w-0 wrap-break-word">
              <span className="text-(--color-text-secondary)">You replied:</span> <span className="font-medium">{sentReply}</span>
            </span>
          </p>
        ) : !answering ? (
          <Button variant="ghost" size="sm" className="-ml-3 self-start" icon={icon('chat')} onClick={() => setAnswering(true)} label="Reply" aria-label={`Reply to ${boost.supporterName}: ${boost.text}`} />
        ) : writing ? (
          <form onSubmit={sendOwn} data-testid="boost-reply-form">
            <VStack gap={3}>
              <TextInput
                label={`Your reply to ${boost.supporterName}`}
                description={`${text.length}/${BOOST_MAX_LENGTH}`}
                value={text}
                maxLength={BOOST_MAX_LENGTH}
                placeholder="e.g. Starting Physics in 10 min!"
                onChange={setText}
                hasAutoFocus
              />
              {error && <Banner role="alert" status="error" title={error} />}
              <HStack gap={2}>
                <Button type="submit" variant="primary" className="flex-1" isLoading={sending} isDisabled={!text.trim()} label="Send reply" />
                <Button variant="ghost" isDisabled={sending} onClick={() => setWriting(false)} label="Cancel" />
              </HStack>
            </VStack>
          </form>
        ) : (
          <HStack gap={2} wrap="wrap" role="group" aria-label={`Reply to ${boost.supporterName}`}>
            {Object.entries(BOOST_REPLIES).map(([key, label]) => (
              <Button key={key} size="sm" label={withoutEmoji(label)} icon={icon(REPLY_ICONS[key])} onClick={() => onReply(boost, { reply: key })} />
            ))}
            <Button size="sm" label="Reply" icon={icon('pencil')} onClick={() => setWriting(true)} />
          </HStack>
        )}
      </VStack>
    </li>
  );
}
