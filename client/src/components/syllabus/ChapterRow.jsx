// One chapter: its name and its status. The student's status is a dropdown (ChapterMenu) that also
// holds the chapter's actions: Hide (built-in) or Rename / Delete (own chapters, marked "· yours").
// Hidden chapters show "Show again" instead. readOnly (supporter): name + status pill only, or a
// "Hidden" tag for the chapters the student hid.
import { useState } from 'react';
import { getErrorMessage, getFormErrors } from '../../api/client.js';
import { unitWords } from '../../utils/syllabus.js';
import ChapterMenu from './ChapterMenu.jsx';
import StatusChip from './StatusChip.jsx';
import TextField from '../ui/TextField.jsx';
import Button from '../ui/Button.jsx';
import Alert from '../ui/Alert.jsx';

export default function ChapterRow({ chapter, unit, readOnly = false, actions }) {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(chapter.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(action) {
    setBusy(true);
    setError('');
    try {
      await action();
      setRenaming(false);
    } catch (err) {
      const { formError, fieldErrors } = getFormErrors(err);
      setError(fieldErrors.name || formError || getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function submitRename(event) {
    event.preventDefault();
    if (!name.trim()) return setError(`Please enter a ${unitWords(unit).one} name`);
    if (name.trim() === chapter.name) return setRenaming(false);
    run(() => actions.rename(chapter, name.trim()));
  }

  return (
    <li className="py-0.5" data-testid="chapter-row" data-chapter-id={chapter.id} data-hidden={chapter.hidden || undefined}>
      <div className="flex min-h-11 items-center gap-2">
        <span className={`min-w-0 flex-1 py-1.5 text-sm ${chapter.hidden ? 'text-faint line-through' : 'text-ink'}`} data-testid="chapter-name">
          {chapter.name}
          {chapter.kind === 'custom' && !readOnly && <span className="ml-1.5 text-xs text-faint">· yours</span>}
        </span>
        {readOnly && chapter.hidden ? (
          <span className="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold text-faint ring-1 ring-line" data-testid="hidden-tag">
            🙈 Hidden
          </span>
        ) : readOnly ? (
          <StatusChip status={chapter.status} />
        ) : chapter.hidden ? (
          <button
            type="button"
            onClick={() => run(() => actions.setHidden(chapter, false))}
            disabled={busy}
            className="min-h-11 shrink-0 rounded-full px-3 text-xs font-semibold text-accent hover:bg-surface-2 disabled:opacity-60"
          >
            Show again
          </button>
        ) : (
          <ChapterMenu
            chapter={chapter}
            unit={unit}
            onPick={(status) => actions.setStatus(chapter, status)}
            onHide={() => run(() => actions.setHidden(chapter, true))}
            onRename={() => {
              setName(chapter.name);
              setError('');
              setRenaming(true);
            }}
            onDelete={() => window.confirm(`Delete "${chapter.name}"?`) && run(() => actions.remove(chapter))}
          />
        )}
      </div>

      {renaming && (
        <form onSubmit={submitRename} className="mb-2 space-y-2 rounded-2xl bg-surface-2 p-3" noValidate data-testid="rename-form">
          <TextField label={`${unitWords(unit).One} name`} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} autoFocus />
          <div className="flex gap-2">
            <Button type="submit" className="flex-1" loading={busy}>
              Save
            </Button>
            <Button type="button" variant="secondary" onClick={() => setRenaming(false)} disabled={busy}>
              Cancel
            </Button>
          </div>
        </form>
      )}
      <Alert tone="error">{error}</Alert>
    </li>
  );
}
