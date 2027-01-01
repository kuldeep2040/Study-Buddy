// Compact subject editor for onboarding: chips with ×, plus "add". (Renaming lives in Settings.)
// Subjects from the exam (JEE / NEET) are locked: a lock icon instead of the ×.
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { getErrorMessage } from '../../api/client.js';
import FormMessage from '../ui/FormMessage.jsx';
import Icon from '../ui/Icon.jsx';

const SIDE = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-(--color-text-secondary)';

export default function SubjectChipsEditor({ subjectsState }) {
  const { subjects, add, remove } = subjectsState;
  const [newName, setNewName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(action) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function handleAdd(event) {
    event.preventDefault();
    run(async () => {
      await add(newName);
      setNewName('');
    });
  }

  return (
    <div className="grid grid-cols-1 gap-3">
      <ul className="flex flex-wrap gap-2" aria-label="Your subjects">
        {subjects.map((subject) => (
          <li key={subject.id} className="flex max-w-full items-center rounded-full pl-4 font-semibold ring-1 ring-(--color-border-emphasized) ring-inset">
            <span className="min-w-0 wrap-break-word">{subject.name}</span>
            {subject.builtIn ? (
              <span role="img" title={`From ${subject.from}`} aria-label={`From ${subject.from}`} className={SIDE}>
                <Icon name="lock" className="h-4 w-4" />
              </span>
            ) : (
              <button
                type="button"
                aria-label={`Remove ${subject.name}`}
                disabled={busy || subjects.length <= 1}
                onClick={() => run(() => remove(subject.id))}
                className={`${SIDE} cursor-pointer hover:bg-(--color-background-muted) hover:text-(--color-text-primary) disabled:cursor-not-allowed disabled:opacity-40`}
              >
                <Icon name="close" className="h-4 w-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
      <form className="flex gap-2" onSubmit={handleAdd}>
        <div className="min-w-0 flex-1">
          <TextInput label="New subject name" isLabelHidden placeholder="Add a subject, e.g. Biology" value={newName} onChange={setNewName} maxLength={30} />
        </div>
        <Button type="submit" isLoading={busy} isDisabled={!newName.trim()} label="Add" />
      </form>
      <FormMessage text={error} />
    </div>
  );
}
