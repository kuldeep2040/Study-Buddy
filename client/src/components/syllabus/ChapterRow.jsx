// One chapter: its name and its status. The student's status is a dropdown (ChapterMenu) that also
// holds the chapter's actions: Hide (built-in) or Rename / Delete (own chapters, marked "yours").
// Hidden chapters show "Show again" instead. readOnly (supporter): name + status pill only, or a
// "Hidden" tag for the chapters the student hid.
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { getErrorMessage, getFormErrors } from '../../api/client.js';
import { unitWords } from '../../utils/syllabus.js';
import ConfirmPopup from '../ui/ConfirmPopup.jsx';
import Icon from '../ui/Icon.jsx';
import ChapterMenu from './ChapterMenu.jsx';
import StatusChip from './StatusChip.jsx';

export default function ChapterRow({ chapter, unit, readOnly = false, actions }) {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(chapter.name);
  const [deleting, setDeleting] = useState(false); // asking "Delete …?"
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
    <li className="py-1" data-testid="chapter-row" data-chapter-id={chapter.id} data-hidden={chapter.hidden || undefined}>
      <div className="flex min-h-11 items-center gap-2">
        <span className={`min-w-0 flex-1 py-1 wrap-break-word hyphens-auto ${chapter.hidden ? 'text-(--color-text-secondary) line-through' : ''}`} data-testid="chapter-name">
          {chapter.name}
          {chapter.kind === 'custom' && !readOnly && <span className="ml-1.5 text-sm text-(--color-text-secondary)">· yours</span>}
        </span>
        {readOnly && chapter.hidden ? (
          <span className="inline-flex min-h-9 shrink-0 items-center gap-1.5 px-3 text-sm text-(--color-text-secondary)" data-testid="hidden-tag">
            <Icon name="eyeOff" className="h-4 w-4" /> Hidden
          </span>
        ) : readOnly ? (
          <StatusChip status={chapter.status} />
        ) : chapter.hidden ? (
          <Button size="sm" variant="ghost" className="text-(--color-text-accent)!" isDisabled={busy} label="Show again" onClick={() => run(() => actions.setHidden(chapter, false))} />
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
            onDelete={() => setDeleting(true)}
          />
        )}
      </div>

      {renaming ? (
        <form onSubmit={submitRename} className="pt-1 pb-3" noValidate data-testid="rename-form">
          <VStack gap={2}>
            <TextInput
              label={`${unitWords(unit).One} name`}
              value={name}
              maxLength={80}
              onChange={setName}
              status={error ? { type: 'error', message: error } : undefined}
              hasAutoFocus
            />
            <div className="flex gap-2">
              <Button type="submit" variant="primary" className="flex-1" isLoading={busy} label="Save" />
              <Button onClick={() => setRenaming(false)} isDisabled={busy} label="Cancel" />
            </div>
          </VStack>
        </form>
      ) : (
        error && (
          <p role="alert" className="pb-2 text-sm text-(--color-text-error)">
            {error}
          </p>
        )
      )}
      {deleting && (
        <ConfirmPopup
          title={`Delete “${chapter.name}”?`}
          text="It will be removed from your syllabus."
          onConfirm={() => actions.remove(chapter)}
          onClose={() => setDeleting(false)}
        />
      )}
    </li>
  );
}
