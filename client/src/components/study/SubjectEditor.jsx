// The subject list editor: "Add a subject" on top (owner, 2026-12-20), then the list: hold ≡ and drag to change the order (the study picker and the syllabus follow it),
// Rename / Delete for the student's own subjects, and "Add a subject". Used in the Home popup
// (Edit) and in Settings → Your subjects. A DSA-only student (topicsOnly) can reorder their topics
// and change the ones they added themselves, but there's no "Add" box (owner, 2026-12-20).
import { useState } from 'react';
import { getErrorMessage } from '../../api/client.js';
import Button from '../ui/Button.jsx';
import SubjectRow from './SubjectRow.jsx';
import { useDragReorder } from '../../hooks/useDragReorder.js';

export default function SubjectEditor({ subjectsState }) {
  const { subjects, add, rename, remove, move, moveError, topicsOnly } = subjectsState;
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const word = topicsOnly ? 'topic' : 'subject';
  const { listRef, handleProps, rowStyle, draggingIndex } = useDragReorder(move);

  async function handleAdd(event) {
    event.preventDefault();
    setAdding(true);
    setError('');
    try {
      await add(newName);
      setNewName('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setAdding(false);
    }
  }

  return (
    <div>
      {!topicsOnly && (
        <form onSubmit={handleAdd} className="flex gap-2">
          <input
            aria-label={`New ${word} name`}
            placeholder="Add a subject, e.g. Biology"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            maxLength={30}
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-line px-3.5 text-base placeholder:text-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-brand-line"
          />
          <Button type="submit" loading={adding} disabled={!newName.trim()}>
            Add
          </Button>
        </form>
      )}
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      <p className={`text-sm text-muted ${topicsOnly ? '' : 'mt-3'}`}>
        Hold ≡ and drag to change the order: the list on Home and the Syllabus tab follow it.
        {subjects.some((s) => s.builtIn) && ` 🔒 ${topicsOnly ? 'Topics' : 'Subjects'} from your exam come by themselves.`}
      </p>
      <ul ref={listRef} className="mt-2 divide-y divide-line" data-testid="subject-list">
        {subjects.map((subject, index) => (
          <SubjectRow
            key={subject.id}
            subject={subject}
            onRename={rename}
            onDelete={remove}
            canDelete={subjects.length > 1}
            handleProps={subjects.length > 1 ? handleProps(index) : null}
            style={rowStyle(index)}
            dragging={index === draggingIndex}
          />
        ))}
      </ul>
      {moveError && <p className="mt-2 text-sm text-danger">{moveError}</p>}
    </div>
  );
}
