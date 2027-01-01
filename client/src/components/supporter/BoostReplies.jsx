// The student's replies to THIS supporter's boosts (❤️ Thanks, 👍 Okay or their own words), newest
// first. Comes with the overview (re-checked every 20 s), so a reply shows up by itself.
// The server sends the replies of the last day.
// ✕ (top-right) hides the replies shown now, on this device: we remember the newest reply's time
// per student, and only replies AFTER it show up again (so a new reply brings the card back).
import { useState } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { IconButton } from '@astryxdesign/core/IconButton';
import { timeAgo } from '../../utils/format.js';
import Icon from '../ui/Icon.jsx';

const storageKey = (studentId) => `studybuddy:boostRepliesHiddenUntil:${studentId}`;

function readHiddenUntil(studentId) {
  try {
    return localStorage.getItem(storageKey(studentId)) ?? '';
  } catch {
    return ''; // private mode / storage blocked: just show everything
  }
}

export default function BoostReplies({ replies, studentId, studentName }) {
  const [hiddenUntil, setHiddenUntil] = useState(() => readHiddenUntil(studentId));

  const hiddenTime = hiddenUntil ? new Date(hiddenUntil).getTime() : 0;
  const visible = (replies ?? []).filter((reply) => new Date(reply.at).getTime() > hiddenTime);
  if (!visible.length) return null;

  function hide() {
    const newest = visible.reduce((latest, reply) => (reply.at > latest ? reply.at : latest), visible[0].at);
    try {
      localStorage.setItem(storageKey(studentId), newest);
    } catch {
      // storage blocked: still hide for now
    }
    setHiddenUntil(newest);
  }

  return (
    <Card className="relative" data-testid="boost-replies">
      <IconButton
        className="absolute! top-1 right-1"
        variant="ghost"
        onClick={hide}
        label="Hide these replies"
        icon={<Icon name="close" className="h-5 w-5" />}
        data-testid="boost-replies-dismiss"
      />
      <Heading level={2} className="flex gap-2 pr-9 text-base! wrap-break-word">
        <Icon name="chat" className="mt-0.5 h-5 w-5 shrink-0 text-(--color-icon-accent)" />
        <span className="min-w-0">{studentName} replied to your boosts</span>
      </Heading>
      <ul className="mt-2 divide-y divide-(--color-border)">
        {visible.map((reply) => (
          <li key={`${reply.at}-${reply.boostText}`} className="py-2.5 last:pb-0" data-testid="boost-reply">
            <p className="font-semibold wrap-break-word">{reply.kind === 'text' ? `“${reply.text}”` : reply.text}</p>
            <p className="text-sm wrap-break-word text-(--color-text-secondary)">
              to “{reply.boostText}” · {timeAgo(reply.at)}
            </p>
          </li>
        ))}
      </ul>
    </Card>
  );
}
