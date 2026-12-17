// Loads data with `fetcher`, then re-loads it every `intervalMs` while the tab is visible,
// and immediately when the tab becomes visible again. Used where data changes ELSEWHERE
// (a supporter watching a student, a student waiting for a supporter to link).
//
// `fetcher` must be stable (wrap it in useCallback if it depends on props).
//
// Optional `cacheKey` (see api/cache.js): the answer is remembered for `freshMs` (default: the
// same as intervalMs). Opening the screen again within that time shows it at once, with no
// request. Leave it out for live data (a running session, boosts, the supporter's live view).
// The key must contain everything the answer depends on (student id, date, month…).
import { useCallback, useEffect, useRef, useState } from 'react';
import { generationOf, readFresh, writeCache } from '../api/cache.js';

export function usePolledData(fetcher, { intervalMs = 30000, cacheKey = null, freshMs = intervalMs } = {}) {
  const [cached] = useState(() => (cacheKey ? readFresh(cacheKey, freshMs) : null)); // only for the first render
  const [data, setData] = useState(cached?.data ?? null);
  const [receivedAt, setReceivedAt] = useState(cached?.at ?? 0); // when `data` arrived (for clock maths)
  const [status, setStatus] = useState(cached ? 'ready' : 'loading'); // 'loading' | 'ready' | 'error'
  const [error, setError] = useState(null); // the axios error, so callers can check e.g. 404
  const [reloadKey, setReloadKey] = useState(0);
  const inFlight = useRef(false); // is a request on its way right now?
  const handledReload = useRef(0); // the last reloadKey that really fetched

  useEffect(() => {
    // Not a refresh() (first open, or the key changed) and a fresh remembered answer exists → use it.
    if (cacheKey && reloadKey === handledReload.current) {
      const hit = readFresh(cacheKey, freshMs);
      if (hit) {
        // Async like a real answer, so the screen updates the same way (and no request is sent).
        const skip = new AbortController();
        Promise.resolve().then(() => {
          if (skip.signal.aborted) return;
          setData(hit.data);
          setReceivedAt(hit.at);
          setError(null);
          setStatus('ready');
        });
        return () => skip.abort();
      }
    }
    handledReload.current = reloadKey;

    const controller = new AbortController();
    const generation = cacheKey ? generationOf(cacheKey) : 0;
    inFlight.current = true;
    fetcher({ signal: controller.signal })
      .finally(() => {
        if (!controller.signal.aborted) inFlight.current = false;
      })
      .then((result) => {
        if (cacheKey) writeCache(cacheKey, result, generation); // even if this screen closed meanwhile
        if (controller.signal.aborted) return;
        setData(result);
        setReceivedAt(Date.now());
        setError(null);
        setStatus('ready');
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(err);
        // Keep showing old data on a hiccup — but a 404 (e.g. link removed) must replace it.
        setStatus((current) => (current === 'ready' && err.response?.status !== 404 ? 'ready' : 'error'));
      });
    return () => controller.abort();
  }, [fetcher, reloadKey, cacheKey, freshMs]);

  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    // Timed / tab-shown checks wait for the previous request instead of cancelling it: on a slow
    // network (answers slower than intervalMs) cancelling meant NO answer ever arrived.
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible' && !inFlight.current) refresh();
    };
    const id = setInterval(refreshIfVisible, intervalMs);
    document.addEventListener('visibilitychange', refreshIfVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [intervalMs, refresh]);

  // setData is exposed so a page can update the screen right after an action (no waiting for a reload).
  return { data, receivedAt, status, error, refresh, setData };
}
