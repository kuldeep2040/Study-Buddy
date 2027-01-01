// One revision in "Revise today": a big tick box, the topic, its subject and which revision it is.
// readOnly (supporter view): the box only shows the state, it can't be tapped.
import { IconButton } from '@astryxdesign/core/IconButton';
import { subjectColor } from '../../utils/subjectColors.js';
import Icon from '../ui/Icon.jsx';
import LateBadge from './LateBadge.jsx';

function TickBox({ done }) {
  return (
    <span
      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-(--radius-inner) ${
        done ? 'bg-(--color-accent) text-(--color-on-accent)' : 'bg-(--color-background-popover) ring-2 ring-(--color-text-secondary) ring-inset'
      }`}
      aria-hidden="true"
    >
      {done && <Icon name="check" className="h-5 w-5" />}
    </span>
  );
}

export default function RevisionRow({ revision, done = false, busy = false, readOnly = false, onToggle }) {
  const label = `${revision.name} (${revision.subject}), revision ${revision.step} of ${revision.totalSteps}`;
  return (
    // -ml-2.5 below: the 44px button is wider than its box, so this lines the box up with the title above
    <li className="flex items-start gap-1 py-2" data-testid="revision-row">
      {readOnly ? (
        <span className="-ml-2.5 flex h-11 w-11 shrink-0 items-center justify-center">
          <TickBox done={done} />
          <span className="sr-only">{done ? 'Done:' : 'To do:'}</span>
        </span>
      ) : (
        <IconButton
          variant="ghost"
          className="-ml-2.5 shrink-0"
          role="checkbox"
          aria-checked={done}
          label={done ? `Undo: ${label}` : `Mark revised: ${label}`}
          isLoading={busy}
          onClick={onToggle}
          icon={<TickBox done={done} />}
        />
      )}
      <div className="grid min-w-0 flex-1 gap-0.5 pt-2.5 pb-1">
        <p className={`font-semibold wrap-break-word ${done ? 'text-(--color-text-secondary) line-through' : ''}`}>{revision.name}</p>
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-(--color-text-secondary)">
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: subjectColor(revision.subject) }} aria-hidden="true" />
          <span>{revision.subject}</span>
          <span aria-hidden="true">·</span>
          <span>
            Revision {revision.step} of {revision.totalSteps}
          </span>
          {!done && <LateBadge days={revision.daysLate} onTile={!readOnly} />}
        </p>
      </div>
    </li>
  );
}
