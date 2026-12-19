// One subject in the editor: its name (+ "🔒 From JEE Main" for subjects that come from an exam),
// Rename / Delete for the student's own subjects, and a ≡ handle to drag it up or down (the study
// picker and the syllabus follow that order; see hooks/useDragReorder.js). Rename opens an inline box.
import { useState } from 'react';
import { getErrorMessage } from '../../api/client.js';
import Icon from '../ui/Icon.jsx';

const smallButton = 'min-h-11 rounded-lg px-2.5 text-sm font-medium disabled:opacity-60';
// touch-none: a finger on the handle drags the row instead of scrolling the page.
const gripButton = '-ml-2 flex h-11 w-10 shrink-0 cursor-grab touch-none select-none items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink active:cursor-grabbing';

export default function SubjectRow({ subject, onRename, onDelete, canDelete, handleProps, style, dragging }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(subject.name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save(event) {
    event.preventDefault();
    if (name.trim() === subject.name) return setEditing(false);
    setSaving(true);
    setError('');
    try {
      await onRename(subject.id, name);
      setEditing(false);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    // Its syllabus section goes too (owner, 2026-12-20), so say how many chapters that is.
    const chapters = subject.chapters ? ` and its ${subject.chapters} chapter${subject.chapters === 1 ? '' : 's'} in your syllabus` : '';
    // window.confirm = the browser's built-in "OK / Cancel" dialog. Simple and works well on phones.
    if (!window.confirm(`Delete "${subject.name}"${chapters}? Past sessions keep their subject name.`)) return;
    setError('');
    try {
      await onDelete(subject.id);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  if (editing) {
    return (
      <li className="py-2" style={style} data-testid="subject-row">
        <form onSubmit={save} className="flex gap-2">
          <input
            aria-label={`New name for ${subject.name}`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={30}
            autoFocus
            className="min-h-11 min-w-0 flex-1 rounded-lg border border-line px-3 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-brand-line"
          />
          <button type="submit" disabled={saving} className={`${smallButton} bg-brand text-white`}>
            Save
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(false);
              setName(subject.name);
              setError('');
            }}
            className={`${smallButton} text-muted hover:bg-surface-2`}
          >
            Cancel
          </button>
        </form>
        {error && <p className="mt-1 text-sm text-danger">{error}</p>}
      </li>
    );
  }

  return (
    <li
      style={style}
      className={`py-1 ${dragging ? 'rounded-xl bg-surface-2 shadow-lg' : ''}`}
      data-testid="subject-row"
      data-builtin={subject.builtIn || undefined}
      data-subject={subject.name}
    >
      <div className="flex items-center gap-1">
        {handleProps && (
          <button type="button" {...handleProps} aria-label={`Move ${subject.name}: drag, or press the up and down arrow keys`} className={gripButton}>
            <Icon name="grip" className="h-5 w-5" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-ink">{subject.name}</p>
          {subject.builtIn && <p className="truncate text-xs text-muted">🔒 From {subject.from}</p>}
        </div>
        {!subject.builtIn && (
          <>
            <button type="button" onClick={() => setEditing(true)} className={`${smallButton} text-accent hover:bg-brand-soft`}>
              Rename
            </button>
            <button
              type="button"
              onClick={remove}
              disabled={!canDelete}
              title={canDelete ? undefined : 'Keep at least one subject'}
              className={`${smallButton} text-danger hover:bg-danger-soft`}
            >
              Delete
            </button>
          </>
        )}
      </div>
      {error && <p className="mt-1 text-sm text-danger">{error}</p>}
    </li>
  );
}
