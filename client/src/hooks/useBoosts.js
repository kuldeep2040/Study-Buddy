// The student's boosts from supporters, re-checked every 20s (like links), with:
//   dismiss(id)             → hide right away, tell the server in the background
//   reply(id, body)         → a quick reply hides at once (sent in the background); own words wait for
//                             the server (and throw, so the box can show the error); `replied` = a short "Sent" note
//   fresh                   → a boost that ARRIVED while the app was open (for the toast + chime)
// Boosts already waiting when the page opens are just listed; only later arrivals "pop".
// With push notifications on, a boost push makes it check AT ONCE (no 20s wait), and the app
// doesn't show its own browser notification (the push already did, so no double alert).
import { useCallback, useEffect, useRef, useState } from 'react';
import { getMyBoosts, markBoostsSeen, replyToBoost } from '../api/boosts.js';
import { usePolledData } from './usePolledData.js';
import { notify, playChime } from '../utils/alerts.js';
import { isPushOnHere, onPushMessage } from '../utils/push.js';

export function useBoosts({ soundEnabled = true, showText = true } = {}) {
  const { data, refresh } = usePolledData(getMyBoosts, { intervalMs: 20000 });

  // A boost push arrived while the app is open → fetch the list now.
  useEffect(() => onPushMessage((kind) => kind === 'boost' && refresh()), [refresh]);
  const [hiddenIds, setHiddenIds] = useState(() => new Set());
  const [fresh, setFresh] = useState(null);
  // When the newest boost we've already had was SENT (ms), null = first answer not received yet.
  // We compare send times, not ids: the server lists only the 10 newest unseen boosts, so after
  // a dismiss an OLDER one (the 11th) moves into the list — it's not new and mustn't "pop".
  const newestKnownAt = useRef(null);

  // Spot boosts sent after everything we had → show a toast, chime, notification.
  useEffect(() => {
    if (!data) return;
    const sentAt = (boost) => Date.parse(boost.createdAt);
    if (newestKnownAt.current !== null) {
      const newest = data.boosts.find((b) => sentAt(b) > newestKnownAt.current); // list is newest first
      if (newest) {
        setFresh(newest);
        if (soundEnabled) playChime('focus');
        // Only when the tab is hidden (notify checks that), only without push, and respecting
        // "Show boost messages on the lock screen".
        isPushOnHere().then((pushOn) => {
          if (pushOn) return;
          if (showText) notify(`💪 Boost from ${newest.supporterName}`, newest.text);
          else notify('💪 You got a boost', 'Open Study Buddy to read it.');
        });
      }
    }
    newestKnownAt.current = Math.max(newestKnownAt.current ?? 0, ...data.boosts.map(sentAt));
  }, [data, soundEnabled, showText]);

  const hide = useCallback((id) => {
    setHiddenIds((current) => new Set(current).add(id));
    setFresh((current) => (current?.id === id ? null : current));
  }, []);

  const dismiss = useCallback(
    (id) => {
      hide(id);
      markBoostsSeen([id]).catch(() => {}); // worst case it shows again on the next check
    },
    [hide],
  );

  const [replied, setReplied] = useState(null); // { name, text } of the reply just sent, for a few seconds
  useEffect(() => {
    if (!replied) return undefined;
    const id = setTimeout(() => setReplied(null), 5000);
    return () => clearTimeout(id);
  }, [replied]);

  const reply = useCallback(
    async (boost, body) => {
      const note = { name: boost.supporterName, text: body.text ?? (body.reply === 'okay' ? '👍 Okay' : '❤️ Thanks') };
      if (body.text === undefined) {
        hide(boost.id);
        setReplied(note);
        replyToBoost(boost.id, body).catch(() => {}); // worst case (offline) it shows again on the next check
        return;
      }
      await replyToBoost(boost.id, body);
      hide(boost.id);
      setReplied(note);
    },
    [hide],
  );

  const boosts = (data?.boosts ?? []).filter((b) => !hiddenIds.has(b.id));
  const hiddenLoaded = (data?.boosts ?? []).length - boosts.length;
  // The server lists at most 10; `total` counts all unseen ones (minus the ones just hidden here).
  const total = Math.max(boosts.length, (data?.total ?? 0) - hiddenLoaded);

  // Stable function: the toast's auto-hide timer depends on it, and Home re-renders every second.
  const closeFresh = useCallback(() => setFresh(null), []);

  return { boosts, total, fresh, closeFresh, dismiss, reply, replied };
}
