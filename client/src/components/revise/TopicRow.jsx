// One topic in "Your topics": its full name, and under it what's next + ●●○○ progress. Tap to see its whole schedule
// (and, for the student, Rename / Delete).
import { useId, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { getErrorMessage } from '../../api/client.js';
import { friendlyDay } from '../../utils/format.js';
import ConfirmPopup from '../ui/ConfirmPopup.jsx';
import Icon from '../ui/Icon.jsx';
import ProgressDots from './ProgressDots.jsx';
import LateBadge from './LateBadge.jsx';

function NextText({ topic }) {
  if (topic.masteredOn) {
    return (
      <span className="flex items-center gap-1 font-semibold text-(--color-text-success)">
        <Icon name="check" className="h-4 w-4" /> Mastered
      </span>
    );
  }
  if (!topic.next) return null;
  if (topic.next.daysLate) return <LateBadge days={topic.next.daysLate} />;
  return <span>Next {friendlyDay(topic.next.dueDate)}</span>;
}

/** One step of the plan, its icon in line with the others. */
function PlanLine({ icon, done = false, children }) {
  return (
    <li className={`flex items-center gap-2 ${done ? '' : 'text-(--color-text-secondary)'}`}>
      <Icon name={icon} className={`h-4 w-4 shrink-0 ${done ? 'text-(--color-icon-accent)' : ''}`} />
      <span>{children}</span>
    </li>
  );
}

/** "Revision 2: done yesterday" / "due Thu, 18 Dec" / "after revision 2" (not scheduled yet). */
function ScheduleLine({ step, revision }) {
  let [icon, text] = ['circle', `after revision ${step - 1}`];
  if (revision?.doneOn) [icon, text] = ['check', `done ${friendlyDay(revision.doneOn)}`];
  else if (revision) [icon, text] = ['clock', `due ${friendlyDay(revision.dueDate)}`];
  return (
    <PlanLine icon={icon} done={Boolean(revision?.doneOn)}>
      Revision {step}: {text}
    </PlanLine>
  );
}

export default function TopicRow({ topic, readOnly = false, onRename, onDelete }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState(null); // null | 'rename'
  const [deleting, setDeleting] = useState(false); // asking "Delete …?"
  const [name, setName] = useState(topic.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const contentId = useId();

  function show(nextMode) {
    setError('');
    setName(topic.name);
    setMode(nextMode);
  }

  async function run(action) {
    setBusy(true);
    setError('');
    try {
      await action();
      setMode(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li data-testid="topic-row">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
        className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] cursor-pointer items-center gap-3 rounded-(--radius-element) px-2 py-3 text-left hover:bg-(--color-background-muted)/50 focus-visible:-outline-offset-2"
      >
        <span className="grid min-w-0 flex-1 gap-1">
          <span className="font-medium wrap-break-word">{topic.name}</span>
          <span className="flex items-center justify-between gap-2 text-sm text-(--color-text-secondary)">
            <NextText topic={topic} />
            <ProgressDots done={topic.stepsDone} total={topic.totalSteps} />
          </span>
        </span>
        <Icon name="chevron" className={`h-5 w-5 shrink-0 text-(--color-icon-secondary) ${open ? '-rotate-90' : 'rotate-90'}`} />
      </button>

      <div id={contentId} hidden={!open} className="pt-1 pb-4">
        {open && (
          <VStack gap={3}>
            <ul className="grid gap-1.5 text-sm" data-testid="topic-plan">
              <PlanLine icon="syllabus" done>
                Studied {friendlyDay(topic.studiedOn)}
              </PlanLine>
              {Array.from({ length: topic.totalSteps }, (_, i) => (
                <ScheduleLine key={i} step={i + 1} revision={topic.revisions.find((r) => r.step === i + 1)} />
              ))}
            </ul>

            {!readOnly && mode === null && (
              <div className="flex gap-2">
                <Button size="sm" label="Rename" onClick={() => show('rename')} />
                <Button size="sm" variant="ghost" label="Delete" onClick={() => setDeleting(true)} />
              </div>
            )}
            {mode === 'rename' && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (name.trim()) run(() => onRename(topic.id, name.trim()));
                }}
              >
                <VStack gap={2}>
                  <TextInput label="New name" value={name} maxLength={80} onChange={setName} hasAutoFocus />
                  <div className="flex gap-2">
                    <Button type="submit" variant="primary" className="flex-1" label="Save" isLoading={busy} isDisabled={!name.trim()} />
                    <Button label="Cancel" isDisabled={busy} onClick={() => show(null)} />
                  </div>
                </VStack>
              </form>
            )}
            {error && <Banner role="alert" status="error" title={error} />}
          </VStack>
        )}
      </div>
      {deleting && (
        <ConfirmPopup title={`Delete “${topic.name}”?`} text="Its revision plan will be deleted too." onConfirm={() => onDelete(topic.id)} onClose={() => setDeleting(false)} />
      )}
    </li>
  );
}
