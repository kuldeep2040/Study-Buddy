// Day-by-day study history, newest first, in pages of 5 study days (days without study are skipped).
// `fetchPage({ page, signal })` loads one page — the student's own or a linked student's,
// so both sides always see exactly the same thing.
import { useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../../api/client.js';
import Card from '../ui/Card.jsx';
import Button from '../ui/Button.jsx';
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
      <Card className="flex items-center justify-center gap-3 py-10 text-muted">
        <Spinner className="h-5 w-5 text-accent" /> Loading history…
      </Card>
    );
  }
  if (status === 'error') return <Card className="text-center text-ink-soft">{error}</Card>;

  const { days, totalPages } = data;
  return (
    <div ref={topRef} className="scroll-mt-4 space-y-3">
      {days.length === 0 && <Card className="text-center text-muted">{emptyText}</Card>}
      <div className={`space-y-3 transition-opacity ${switching ? 'opacity-50' : ''}`} aria-busy={switching}>
        {days.map((day) => (
          <HistoryDay key={day.date} day={day} />
        ))}
      </div>
      {totalPages > 1 && (
        <nav className="flex items-center gap-2" aria-label="History pages">
          <Button variant="secondary" className="flex-1" disabled={page <= 1 || switching} onClick={() => goTo(page - 1)}>
            <Icon name="back" className="h-4 w-4" /> Newer
          </Button>
          <span className="min-w-20 text-center text-sm text-muted" aria-live="polite">
            {page} of {totalPages}
          </span>
          <Button variant="secondary" className="flex-1" disabled={page >= totalPages || switching} onClick={() => goTo(page + 1)}>
            Older <Icon name="chevron" className="h-4 w-4" />
          </Button>
        </nav>
      )}
      {error && status === 'ready' && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}
