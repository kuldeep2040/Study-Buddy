// Loads ONE calendar month from a history endpoint (the student's own or a linked student's) and
// re-checks it every 2 minutes. Months in the future have no study yet, so they aren't fetched.
// The answer carries its `month`, so the calendar never shows one month's days under another's title.
import { useCallback } from 'react';
import { usePolledData } from './usePolledData.js';
import { monthWindow } from '../utils/month.js';

// `cacheKey` (e.g. 'history:month'): each month is remembered for 2 minutes (flipping back and
// forth between months doesn't download them again).
export function useMonthHistory(fetchHistory, month, currentMonth, cacheKey = null) {
  const fetcher = useCallback(
    async ({ signal }) => {
      if (month > currentMonth) return { month, days: [], nextBefore: 'future' }; // "future": older months exist
      const result = await fetchHistory({ ...monthWindow(month), signal });
      return { ...result, month };
    },
    [fetchHistory, month, currentMonth],
  );
  const polled = usePolledData(fetcher, { intervalMs: 120000, cacheKey: cacheKey && `${cacheKey}:${month}:${currentMonth}` });
  const current = polled.data?.month === month ? polled.data : null; // still showing an older month? → loading
  return { ...polled, data: current, loading: !current && polled.status !== 'error' };
}
