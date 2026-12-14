// The student's replies to THIS supporter's boosts (❤️ Thanks, 👍 Okay or their own words), newest
// first. Comes with the overview (re-checked every 20 s), so a reply shows up by itself.
// Boosts are cleaned up a day after the student saw them, so this covers about the last day.
// ✕ (top-right) hides the replies shown now, on this device: we remember the newest reply's time
// per student, and only replies AFTER it show up again (so a new reply brings the card back).
import { useState } from 'react';
import { timeAgo } from '../../utils/format.js';
import Card from '../ui/Card.jsx';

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
      <button
        type="button"
        onClick={hide}
        aria-label="Hide these replies"
        className="absolute top-1 right-1 flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-surface-2"
        data-testid="boost-replies-dismiss"
      >
        ✕
      </button>
      <h2 className="pr-8 text-sm font-semibold text-ink">💬 {studentName} replied to your boosts</h2>
      <ul className="mt-2 divide-y divide-line">
        {visible.map((reply) => (
          <li key={`${reply.at}-${reply.boostText}`} className="py-2 text-sm" data-testid="boost-reply">
            <p className="font-semibold wrap-break-word text-ink">{reply.kind === 'text' ? `“${reply.text}”` : reply.text}</p>
            <p className="truncate text-xs text-muted">
              to “{reply.boostText}” · {timeAgo(reply.at)}
            </p>
          </li>
        ))}
      </ul>
    </Card>
  );
}
