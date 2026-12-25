// One topic in "Your topics": its full name, and under it what's next + ●●○○ progress. Tap to see its whole schedule
// (and, for the student, Rename / Delete).
import { useState } from 'react';
import { getErrorMessage } from '../../api/client.js';
import { friendlyDay } from '../../utils/format.js';
import Button from '../ui/Button.jsx';
import Alert from '../ui/Alert.jsx';
import TextField from '../ui/TextField.jsx';
import ProgressDots from './ProgressDots.jsx';
import LateBadge from './LateBadge.jsx';

function NextText({ topic }) {
  if (topic.masteredOn) return <span className="font-semibold text-success">Mastered ✅</span>;
  if (!topic.next) return null;
  if (topic.next.daysLate) return <LateBadge days={topic.next.daysLate} />;
  return <span>Next {friendlyDay(topic.next.dueDate)}</span>;
}

/** "Revision 2: ✓ done yesterday" / "due Thu, 18 Dec" / "after revision 2" (not scheduled yet). */
function ScheduleLine({ step, revision }) {
  let text = `after revision ${step - 1}`;
  if (revision?.doneOn) text = `✓ done ${friendlyDay(revision.doneOn)}`;
  else if (revision) text = `due ${friendlyDay(revision.dueDate)}`;
  return (
    <li className={revision?.doneOn ? 'text-success' : ''}>
      Revision {step}: {text}
    </li>
  );
}

export default function TopicRow({ topic, readOnly = false, onRename, onDelete }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState(null); // null | 'rename' | 'delete'
  const [name, setName] = useState(topic.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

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
    <li className="py-1" data-testid="topic-row">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="block min-h-11 w-full rounded-xl py-2 text-left">
        <span className="block font-medium break-words text-ink">{topic.name}</span>
        <span className="mt-1 flex items-center justify-between gap-2 text-sm text-muted">
          <NextText topic={topic} />
          <ProgressDots done={topic.stepsDone} total={topic.totalSteps} />
        </span>
      </button>

      {open && (
        <div className="mb-2 space-y-3 rounded-2xl bg-surface-2 p-3 text-sm">
          <ul className="space-y-1 text-ink-soft">
            <li>Studied {friendlyDay(topic.studiedOn)}</li>
            {Array.from({ length: topic.totalSteps }, (_, i) => (
              <ScheduleLine key={i} step={i + 1} revision={topic.revisions.find((r) => r.step === i + 1)} />
            ))}
          </ul>

          {!readOnly && mode === null && (
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setMode('rename')}>
                Rename
              </Button>
              <Button variant="ghost" onClick={() => setMode('delete')}>
                Delete
              </Button>
            </div>
          )}
          {mode === 'rename' && (
            <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); run(() => onRename(topic.id, name.trim())); }}>
              <TextField label="New name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} autoFocus />
              <div className="flex gap-2">
                <Button type="submit" loading={busy} disabled={!name.trim()}>
                  Save
                </Button>
                <Button variant="ghost" onClick={() => setMode(null)}>
                  Cancel
                </Button>
              </div>
            </form>
          )}
          {mode === 'delete' && (
            <div className="space-y-2">
              <p className="text-ink">Delete “{topic.name}” and its revision plan?</p>
              <div className="flex gap-2">
                <Button variant="danger" loading={busy} onClick={() => run(() => onDelete(topic.id))}>
                  Delete
                </Button>
                <Button variant="ghost" onClick={() => setMode(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
          <Alert tone="error">{error}</Alert>
        </div>
      )}
    </li>
  );
}
