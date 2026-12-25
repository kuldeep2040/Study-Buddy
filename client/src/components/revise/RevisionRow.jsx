// One revision in "Revise today": a big tick box, the topic, its subject and which revision it is.
// readOnly (supporter view): the box only shows the state, it can't be tapped.
import { subjectColor } from '../../utils/subjectColors.js';
import Spinner from '../ui/Spinner.jsx';
import LateBadge from './LateBadge.jsx';

function TickBox({ done, busy }) {
  return (
    <span
      className={`flex h-6 w-6 items-center justify-center rounded-lg transition ${done ? 'bg-brand text-white' : 'ring-2 ring-line ring-inset'}`}
      aria-hidden="true"
    >
      {busy ? <Spinner className="h-4 w-4 text-accent" /> : done && '✓'}
    </span>
  );
}

export default function RevisionRow({ revision, done = false, busy = false, readOnly = false, onToggle }) {
  const label = `${revision.name} (${revision.subject}), revision ${revision.step} of ${revision.totalSteps}`;
  return (
    <li className="flex items-start gap-2 py-3" data-testid="revision-row">
      {readOnly ? (
        <span className="flex h-11 w-11 shrink-0 items-center justify-center">
          <TickBox done={done} />
        </span>
      ) : (
        <button
          type="button"
          role="checkbox"
          aria-checked={done}
          aria-label={done ? `Undo: ${label}` : `Mark revised: ${label}`}
          disabled={busy}
          onClick={onToggle}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-surface-2 disabled:opacity-60"
        >
          <TickBox done={done} busy={busy} />
        </button>
      )}
      <div className="min-w-0 flex-1 space-y-1 pt-0.5">
        <p className={`font-medium break-words ${done ? 'text-muted line-through' : 'text-ink'}`}>{revision.name}</p>
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-muted">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: subjectColor(revision.subject) }} aria-hidden="true" />
          <span>{revision.subject}</span>
          <span aria-hidden="true">·</span>
          <span>
            Revision {revision.step} of {revision.totalSteps}
          </span>
          {!done && <LateBadge days={revision.daysLate} />}
        </p>
      </div>
    </li>
  );
}
