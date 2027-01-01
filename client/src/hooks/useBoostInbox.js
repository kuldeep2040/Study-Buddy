// The student's boosts from supporters, re-checked every 20s, with:
//   boosts, total           → the ones still waiting (not answered, not hidden)
//   handled                 → loaded ones answered or hidden just now (the earlier list shows them at once)
//   latest                  → the last boost sent, while it's waiting (the line on Home), else null
//   dismiss(id)             → hide right away, tell the server in the background
//   reply(boost, body)      → a quick reply shows at once (sent in the background); own words wait for
//                             the server (and throw, so the box can show the error); `replied` = a short "Sent" note
//   sentReplies             → { boostId: text } answered just now, before the server's list says so
//   changes                 → goes up when the server has saved something (the earlier list reloads)
//   fresh                   → a boost that ARRIVED while the app was open (for the toast + chime)
// Boosts already waiting when the app opens are just listed; only later arrivals "pop".
// With push notifications on, a boost push makes it check AT ONCE (no 20s wait), and the app
// doesn't show its own browser notification (the push already did, so no double alert).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getMyBoosts, markBoostsSeen, replyToBoost } from '../api/boosts.js';
import { readFresh } from '../api/cache.js';
import { getSettings } from '../api/settings.js';
import { notify, playChime } from '../utils/alerts.js';
import { BOOST_REPLIES } from '../utils/boostPresets.js';
import { todayIst } from '../utils/format.js';
import { isPushOnHere, onPushMessage } from '../utils/push.js';
import { usePolledData } from './usePolledData.js';

// Sound and lock-screen text follow the settings; only needed at the moment a boost arrives.
async function announce(boost) {
  const settings = readFresh(`settings:${todayIst()}`, 300000)?.data ?? (await getSettings().catch(() => null));
  if (settings?.soundEnabled ?? true) playChime('focus');
  // Only when the tab is hidden (notify checks that) and only without push.
  if (await isPushOnHere()) return;
  if (settings?.pushShowText ?? true) notify(`💪 Boost from ${boost.supporterName}`, boost.text);
  else notify('💪 You got a boost', 'Open Study Buddy to read it.');
}

const without = (object, key) => Object.fromEntries(Object.entries(object).filter(([k]) => k !== key));

export function useBoostInbox() {
  const { data, refresh } = usePolledData(getMyBoosts, { intervalMs: 20000 });

  // A boost push arrived while the app is open → fetch the list now.
  useEffect(() => onPushMessage((kind) => kind === 'boost' && refresh()), [refresh]);
  const [hiddenIds, setHiddenIds] = useState(() => new Set());
  const [sentReplies, setSentReplies] = useState({});
  const [changes, setChanges] = useState(0);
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
        announce(newest);
      }
    }
    newestKnownAt.current = Math.max(newestKnownAt.current ?? 0, ...data.boosts.map(sentAt));
  }, [data]);

  const hide = useCallback((id) => {
    setHiddenIds((current) => new Set(current).add(id));
    setFresh((current) => (current?.id === id ? null : current));
  }, []);
  // The server didn't get it (e.g. offline): show the boost again instead of losing it silently.
  const unhide = useCallback((id) => {
    setHiddenIds((current) => new Set([...current].filter((hidden) => hidden !== id)));
    setSentReplies((current) => without(current, id));
  }, []);
  const saved = useCallback(() => setChanges((n) => n + 1), []);

  const dismiss = useCallback(
    (id) => {
      hide(id);
      markBoostsSeen([id]).then(saved, () => unhide(id));
    },
    [hide, unhide, saved],
  );

  const [replied, setReplied] = useState(null); // { name, text } of the reply just sent, for a few seconds
  useEffect(() => {
    if (!replied) return undefined;
    const id = setTimeout(() => setReplied(null), 5000);
    return () => clearTimeout(id);
  }, [replied]);

  const reply = useCallback(
    async (boost, body) => {
      const text = body.text ?? BOOST_REPLIES[body.reply];
      const showSent = () => {
        hide(boost.id);
        setSentReplies((current) => ({ ...current, [boost.id]: text }));
        setReplied({ name: boost.supporterName, text });
      };
      if (body.text !== undefined) {
        await replyToBoost(boost.id, body);
        showSent();
        saved();
        return;
      }
      showSent();
      replyToBoost(boost.id, body).then(saved, (error) => {
        if (error.response?.status === 409) return saved(); // already answered (another device): reload the list
        unhide(boost.id);
        setReplied(null);
      });
    },
    [hide, unhide, saved],
  );

  // Stable function: the toast's auto-hide timer depends on it.
  const closeFresh = useCallback(() => setFresh(null), []);

  return useMemo(() => {
    const loaded = data?.boosts ?? [];
    const boosts = loaded.filter((b) => !hiddenIds.has(b.id));
    // The server lists at most 10; `total` counts all unseen ones (minus the ones just hidden here).
    const total = Math.max(boosts.length, (data?.total ?? 0) - (loaded.length - boosts.length));
    const latest = boosts.find((b) => b.id === data.latestId) ?? null;
    const handled = loaded.filter((b) => hiddenIds.has(b.id));
    return { boosts, total, handled, latest, fresh, closeFresh, dismiss, reply, replied, sentReplies, changes };
  }, [data, hiddenIds, fresh, closeFresh, dismiss, reply, replied, sentReplies, changes]);
}
