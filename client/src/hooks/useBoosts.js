// The student's boosts from supporters, re-checked every 20s (like links), with:
//   dismiss(id) / thank(id) → hide right away, tell the server in the background
//   fresh                   → a boost that ARRIVED while the app was open (for the toast + chime)
// Boosts already waiting when the page opens are just listed; only later arrivals "pop".
// With push notifications on, a boost push makes it check AT ONCE (no 20s wait), and the app
// doesn't show its own browser notification (the push already did, so no double alert).
import { useCallback, useEffect, useRef, useState } from 'react';
import { getMyBoosts, markBoostsSeen, thankBoost } from '../api/boosts.js';
import { usePolledData } from './usePolledData.js';
import { notify, playChime } from '../utils/alerts.js';
import { isPushOnHere, onPushMessage } from '../utils/push.js';

export function useBoosts({ soundEnabled = true, showText = true } = {}) {
  const { data, refresh } = usePolledData(getMyBoosts, { intervalMs: 20000 });

  // A boost push arrived while the app is open → fetch the list now.
  useEffect(() => onPushMessage((kind) => kind === 'boost' && refresh()), [refresh]);
  const [hiddenIds, setHiddenIds] = useState(() => new Set());
  const [fresh, setFresh] = useState(null);
  const knownIds = useRef(null); // null = first answer not received yet

  // Spot boosts we haven't seen in an earlier answer → show a toast, chime, notification.
  useEffect(() => {
    if (!data) return;
    const ids = data.boosts.map((b) => b.id);
    if (knownIds.current) {
      const newest = data.boosts.find((b) => !knownIds.current.has(b.id));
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
    knownIds.current = new Set([...(knownIds.current ?? []), ...ids]);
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

  const thank = useCallback(
    (id) => {
      hide(id);
      thankBoost(id).catch(() => {});
    },
    [hide],
  );

  const boosts = (data?.boosts ?? []).filter((b) => !hiddenIds.has(b.id));
  const hiddenLoaded = (data?.boosts ?? []).length - boosts.length;
  // The server lists at most 10; `total` counts all unseen ones (minus the ones just hidden here).
  const total = Math.max(boosts.length, (data?.total ?? 0) - hiddenLoaded);

  // Stable function: the toast's auto-hide timer depends on it, and Home re-renders every second.
  const closeFresh = useCallback(() => setFresh(null), []);

  return { boosts, total, fresh, closeFresh, dismiss, thank };
}
