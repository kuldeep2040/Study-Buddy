// Day-by-day study history, newest first, in pages of 5 study days (days without study are skipped).
// `fetchPage({ page, signal })` loads one page — the student's own or a linked student's,
// so both sides always see exactly the same thing.
import { useEffect, useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { VStack } from '@astryxdesign/core/VStack';
import { getErrorMessage } from '../../api/client.js';
import Icon from '../ui/Icon.jsx';
import Spinner from '../ui/Spinner.jsx';
import HistoryDay from './HistoryDay.jsx';

// `refreshKey` (optional): when it changes, the page on screen is loaded again quietly (e.g. after
// a session ended), without a spinner.
export default function HistoryList({ fetchPage, emptyText = 'No study sessions yet.', refreshKey }) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null); // { days, page, totalPages }
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [error, setError] = useState('');
  const [switching, setSwitching] = useState(false); // loading another page (the old one stays, dimmed)
  const topRef = useRef(null);

  // Another student (supporter switching students): start again at page 1.
  const [source, setSource] = useState(() => fetchPage);
  if (source !== fetchPage) {
    setSource(() => fetchPage);
    setPage(1);
    setStatus('loading');
  }

  // Load the current page (again when the page number or the student changes).
  useEffect(() => {
    const controller = new AbortController();
    setSwitching(true);
    fetchPage({ page, signal: controller.signal })
      .then((next) => {
        if (controller.signal.aborted) return;
        // The list got shorter (e.g. a session was deleted)? Go to the last page that exists.
        if (next.days.length === 0 && page > next.totalPages) return setPage(next.totalPages);
        setData(next);
        setError('');
        setStatus('ready');
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(getErrorMessage(err));
        setStatus((current) => (current === 'ready' ? 'ready' : 'error')); // keep showing the old page
      })
      .finally(() => !controller.signal.aborted && setSwitching(false));
    return () => controller.abort();
  }, [fetchPage, page]);

  // A quiet refresh of the page on screen.
  const lastRefreshKey = useRef(refreshKey);
  useEffect(() => {
    if (refreshKey === undefined || refreshKey === lastRefreshKey.current) return undefined;
    const isFirstSignal = !lastRefreshKey.current; // 0 → the week's FIRST answer: the page above is just as new
    lastRefreshKey.current = refreshKey;
    if (isFirstSignal) return undefined;
    const controller = new AbortController();
    fetchPage({ page, signal: controller.signal })
      .then((next) => !controller.signal.aborted && next.days.length > 0 && setData(next))
      .catch(() => {}); // a quiet refresh: keep showing what we have
    return () => controller.abort();
    // Only when refreshKey changes (a page change already loads fresh data).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  function goTo(nextPage) {
    setPage(nextPage);
    // On a phone the buttons are at the bottom: bring the start of the list back into view.
    if (topRef.current && topRef.current.getBoundingClientRect().top < 0) {
      topRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  if (status === 'loading') {
    return (
      <Card>
        {/* About as tall as a page of five days, so the page doesn't jump */}
        <p className="flex min-h-72 items-center justify-center gap-3 text-(--color-text-secondary)">
          <Spinner className="h-5 w-5 text-(--color-icon-accent)" /> Loading history…
        </p>
      </Card>
    );
  }
  if (status === 'error') return <Card>{error}</Card>;

  const { days, totalPages } = data;
  return (
    // scroll-mt: goTo() stops here, clear of the sticky top bar
    <VStack ref={topRef} gap={3} className="scroll-mt-20">
      {days.length === 0 ? (
        <Card className="text-(--color-text-secondary)">{emptyText}</Card>
      ) : (
        <Card padding={0} className="overflow-hidden">
          <ul className={`divide-y divide-(--color-border) transition-opacity motion-reduce:transition-none ${switching ? 'opacity-50' : ''}`} aria-busy={switching}>
            {days.map((day) => (
              <HistoryDay key={day.date} day={day} />
            ))}
          </ul>
        </Card>
      )}
      {totalPages > 1 && (
        <nav className="flex items-center gap-2" aria-label="History pages">
          <Button
            className="flex-1"
            label="Newer"
            isDisabled={page <= 1 || switching}
            onClick={() => goTo(page - 1)}
            icon={<Icon name="back" className="h-4 w-4" />}
          />
          <span className="min-w-12 shrink-0 text-center text-sm text-(--color-text-secondary) tabular-nums" aria-live="polite">
            {page} of {totalPages}
          </span>
          <Button
            className="flex-1"
            label="Older"
            isDisabled={page >= totalPages || switching}
            onClick={() => goTo(page + 1)}
            endContent={<Icon name="chevron" className="h-4 w-4" />}
          />
        </nav>
      )}
      {error && status === 'ready' && (
        <p role="alert" className="text-sm text-(--color-text-error)">
          {error}
        </p>
      )}
    </VStack>
  );
}
