// Settings → "Exams & daily goal": every exam with its countdown. Tap one to edit or delete it,
// "+ Add an exam" for the next one. Past exams stay, marked done (owner may change that).
// `examsState` comes from useExams(); after a change, onChanged() refreshes the settings' headline exam.
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { VStack } from '@astryxdesign/core/VStack';
import { examDateLabel, examDaysLabel } from '../../utils/format.js';
import Icon from '../ui/Icon.jsx';
import Spinner from '../ui/Spinner.jsx';
import ExamForm from './ExamForm.jsx';

function ExamRow({ exam, onEdit }) {
  const done = exam.daysLeft < 0;
  const daysColor = done ? 'text-(--color-text-secondary)' : exam.daysLeft <= 7 ? 'text-(--color-text-warning)' : 'text-(--color-text-accent)';
  return (
    <button
      type="button"
      onClick={onEdit}
      data-testid="exam-row"
      className="-mx-2 flex min-h-16 w-[calc(100%+1rem)] cursor-pointer items-center gap-3 rounded-(--radius-element) px-2 py-2 text-left hover:bg-(--color-background-muted)/50 focus-visible:-outline-offset-2"
    >
      <Icon name={done ? 'check' : 'flag'} className="h-5 w-5 shrink-0 text-(--color-icon-secondary)" />
      <span className="grid min-w-0 flex-1">
        <span className={`font-semibold wrap-break-word ${done ? 'text-(--color-text-secondary)' : ''}`}>{exam.name}</span>
        <span className="text-sm text-(--color-text-secondary)">{examDateLabel(exam.date)}</span>
      </span>
      <span className={`shrink-0 text-sm font-semibold ${daysColor}`}>{examDaysLabel(exam.daysLeft)}</span>
      <Icon name="pencil" className="h-5 w-5 shrink-0 text-(--color-icon-secondary)" />
    </button>
  );
}

export default function ExamList({ examsState }) {
  const { exams, status, error, retry, add, update, remove } = examsState;
  const [editingId, setEditingId] = useState(null); // an exam id, 'new', or null

  if (status === 'loading') {
    return (
      <p className="flex items-center gap-2 text-sm text-(--color-text-secondary)">
        <Spinner className="h-4 w-4 text-(--color-icon-accent)" /> Loading your exams…
      </p>
    );
  }
  if (status === 'error') {
    return (
      <VStack gap={2} hAlign="start">
        <p className="text-(--color-text-error)">{error}</p>
        <Button onClick={retry} label="Try again" />
      </VStack>
    );
  }

  const upcoming = exams.filter((e) => e.daysLeft >= 0);
  const done = exams.filter((e) => e.daysLeft < 0);
  const close = () => setEditingId(null);
  const row = (exam) => (
    <li key={exam.id}>
      {editingId === exam.id ? (
        <ExamForm exam={exam} onCancel={close} onSave={async (changes) => (await update(exam.id, changes), close())} onDelete={async () => (await remove(exam.id), close())} />
      ) : (
        <ExamRow exam={exam} onEdit={() => setEditingId(exam.id)} />
      )}
    </li>
  );

  return (
    <VStack gap={2} data-testid="exam-list">
      {upcoming.length === 0 && <p className="text-(--color-text-secondary)">No upcoming exam. Add your next one! 🎯</p>}
      <ul className="divide-y divide-(--color-border)">{upcoming.map(row)}</ul>
      {done.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-(--color-text-secondary)">Done</h3>
          <ul className="divide-y divide-(--color-border)">{done.map(row)}</ul>
        </div>
      )}
      {editingId === 'new' ? (
        <ExamForm onCancel={close} onSave={async (exam) => (await add(exam), close())} />
      ) : (
        <Button width="100%" label="+ Add an exam" onClick={() => setEditingId('new')} />
      )}
    </VStack>
  );
}
