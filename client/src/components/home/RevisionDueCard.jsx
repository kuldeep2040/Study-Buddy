// Home: "📚 3 topics to revise today" → opens the Revise tab. Hidden when nothing is due
// (and while loading / on errors: it's a reminder, not essential).
import { Link } from 'react-router-dom';
import { getRevisionsToday } from '../../api/revisions.js';
import { usePolledData } from '../../hooks/usePolledData.js';
import { todayIst } from '../../utils/format.js';
import Icon from '../ui/Icon.jsx';

export default function RevisionDueCard() {
  const { data } = usePolledData(getRevisionsToday, { intervalMs: 300000, cacheKey: `revisions:today:${todayIst()}` });
  const due = data?.due ?? [];
  if (due.length === 0) return null;
  const late = due.filter((r) => r.daysLate > 0).length;

  return (
    <Link
      to="/revise"
      data-testid="revision-due-card"
      className="flex min-h-14 items-center gap-3 rounded-3xl bg-surface p-4 shadow-sm shadow-black/[0.04] hover:bg-surface-2"
    >
      <span className="text-2xl" aria-hidden="true">
        📚
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">
          {due.length === 1 ? '1 topic' : `${due.length} topics`} to revise today
        </span>
        <span className="block text-sm text-muted">{late ? `${late} from earlier days · tap to start` : 'A few minutes each keeps them fresh'}</span>
      </span>
      <Icon name="chevron" className="h-5 w-5 shrink-0 text-muted" />
    </Link>
  );
}
