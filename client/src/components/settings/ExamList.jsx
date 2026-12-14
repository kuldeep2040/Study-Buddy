// Settings → "Exams & daily goal": every exam with its countdown. Tap one to edit or delete it,
// "+ Add an exam" for the next one. Past exams stay, marked done (owner may change that).
// `examsState` comes from useExams(); after a change, onChanged() refreshes the settings' headline exam.
import { useState } from 'react';
import { examDateLabel, examDaysLabel } from '../../utils/format.js';
import Button from '../ui/Button.jsx';
import Spinner from '../ui/Spinner.jsx';
import ExamForm from './ExamForm.jsx';

function ExamRow({ exam, onEdit }) {
  const done = exam.daysLeft < 0;
  return (
    <button
      type="button"
      onClick={onEdit}
      data-testid="exam-row"
      className="flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left hover:bg-surface-2"
    >
      <span className="text-xl" aria-hidden="true">
        {done ? '✅' : '📝'}
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block truncate font-semibold ${done ? 'text-muted' : 'text-ink'}`}>{exam.name}</span>
        <span className="block text-sm text-muted">{examDateLabel(exam.date)}</span>
      </span>
      <span className={`shrink-0 text-sm font-semibold tabular-nums ${done ? 'text-muted' : exam.daysLeft <= 7 ? 'text-highlight' : 'text-accent'}`}>
        {examDaysLabel(exam.daysLeft)}
      </span>
    </button>
  );
}

export default function ExamList({ examsState }) {
  const { exams, status, error, retry, add, update, remove } = examsState;
  const [editingId, setEditingId] = useState(null); // an exam id, 'new', or null

  if (status === 'loading') {
    return (
      <p className="flex items-center gap-2 text-sm text-muted">
        <Spinner className="h-4 w-4 text-accent" /> Loading your exams…
      </p>
    );
  }
  if (status === 'error') {
    return (
      <div className="space-y-2 text-sm">
        <p className="text-danger">{error}</p>
        <Button variant="secondary" onClick={retry}>
          Try again
        </Button>
      </div>
    );
  }

  const upcoming = exams.filter((e) => e.daysLeft >= 0);
  const done = exams.filter((e) => e.daysLeft < 0);
  const close = () => setEditingId(null);
  const row = (exam) =>
    editingId === exam.id ? (
      <ExamForm key={exam.id} exam={exam} onCancel={close} onSave={async (changes) => (await update(exam.id, changes), close())} onDelete={async () => (await remove(exam.id), close())} />
    ) : (
      <ExamRow key={exam.id} exam={exam} onEdit={() => setEditingId(exam.id)} />
    );

  return (
    <div className="space-y-2" data-testid="exam-list">
      {upcoming.length === 0 && <p className="px-1 text-sm text-muted">No upcoming exam. Add your next one! 🎯</p>}
      {upcoming.map(row)}
      {done.length > 0 && (
        <>
          <p className="px-1 pt-2 text-xs font-semibold tracking-wider text-muted uppercase">Done</p>
          {done.map(row)}
        </>
      )}
      {editingId === 'new' ? (
        <ExamForm onCancel={close} onSave={async (exam) => (await add(exam), close())} />
      ) : (
        <Button variant="secondary" className="w-full" onClick={() => setEditingId('new')}>
          + Add an exam
        </Button>
      )}
    </div>
  );
}
