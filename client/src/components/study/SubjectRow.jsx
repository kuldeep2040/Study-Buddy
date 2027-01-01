// One subject in the editor: its name (+ "From JEE Main" for subjects that come from an exam),
// Rename / Delete for the student's own subjects, and a ≡ handle to drag it up or down (the study
// picker and the syllabus follow that order; see hooks/useDragReorder.js). Rename opens an inline box.
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { StackItem } from '@astryxdesign/core/Stack';
import { TextInput } from '@astryxdesign/core/TextInput';
import { getErrorMessage } from '../../api/client.js';
import ConfirmPopup from '../ui/ConfirmPopup.jsx';
import Icon from '../ui/Icon.jsx';

// touch-none: a finger on the handle drags the row instead of scrolling the page.
const gripButton = '-ml-2 flex h-11 w-10 shrink-0 cursor-grab touch-none select-none items-center justify-center rounded-lg text-(--color-icon-secondary) hover:bg-(--color-background-muted) hover:text-(--color-text-primary) active:cursor-grabbing';

export default function SubjectRow({ subject, onRename, onDelete, canDelete, handleProps, style, dragging }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(subject.name);
  const [deleting, setDeleting] = useState(false); // asking "Delete …?"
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

  // Its syllabus section goes too (owner, 2026-12-20), so say how many chapters that is.
  const chapters = subject.chapters ? `Its ${subject.chapters} chapter${subject.chapters === 1 ? '' : 's'} in your syllabus will be deleted too. ` : '';

  if (editing) {
    return (
      <li className="py-2" style={style} data-testid="subject-row">
        <form onSubmit={save} className="flex gap-2">
          <StackItem size="fill">
            <TextInput label={`New name for ${subject.name}`} isLabelHidden value={name} onChange={setName} maxLength={30} hasAutoFocus />
          </StackItem>
          <Button type="submit" isDisabled={saving} label="Save" />
          <Button
            variant="ghost"
            onClick={() => {
              setEditing(false);
              setName(subject.name);
              setError('');
            }}
            label="Cancel"
          />
        </form>
        {error && <p className="mt-1 text-sm text-(--color-text-error)">{error}</p>}
      </li>
    );
  }

  return (
    <li
      style={style}
      className={`py-1 ${dragging ? 'rounded-xl bg-(--color-background-muted) shadow-lg' : ''}`}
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
          <p className="truncate font-medium">{subject.name}</p>
          {subject.builtIn && (
            <p className="truncate text-sm text-(--color-text-secondary)">
              <Icon name="lock" className="inline h-4 w-4 align-[-0.15em]" /> From {subject.from}
            </p>
          )}
        </div>
        {!subject.builtIn && (
          <>
            <Button variant="ghost" onClick={() => setEditing(true)} label="Rename" />
            <Button
              variant="ghost"
              className="text-(--color-text-error)!"
              onClick={() => setDeleting(true)}
              isDisabled={!canDelete}
              title={canDelete ? undefined : 'Keep at least one subject'}
              label="Delete"
            />
          </>
        )}
      </div>
      {deleting && (
        <ConfirmPopup
          title={`Delete “${subject.name}”?`}
          text={`${chapters}Past sessions keep their subject name.`}
          onConfirm={() => onDelete(subject.id)}
          onClose={() => setDeleting(false)}
        />
      )}
    </li>
  );
}
