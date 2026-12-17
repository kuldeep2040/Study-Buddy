// Syllabus tab: every chapter of the student's exam with a one-tap status chip.
//   JEE / NEET in an exam name → the built-in chapter list appears by itself (server decides).
//   Any exam → "+ Add a chapter" for the student's own chapters (JEE / NEET too).
//   Overview card · status filter · one section per subject (tap to open).
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSyllabus } from '../hooks/useSyllabus.js';
import { useSubjects } from '../hooks/useSubjects.js';
import { CHAPTER_STATUSES, subjectChoices, syllabusLabel, visibleChapters } from '../utils/syllabus.js';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Alert from '../components/ui/Alert.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import Icon from '../components/ui/Icon.jsx';
import ChipPicker from '../components/tests/ChipPicker.jsx';
import SyllabusOverview from '../components/syllabus/SyllabusOverview.jsx';
import SubjectSection from '../components/syllabus/SubjectSection.jsx';
import AddChapterForm from '../components/syllabus/AddChapterForm.jsx';

const COUNT_FIELD = { 'not-done': 'notDone', 'in-progress': 'inProgress', done: 'done', 'needs-revision': 'needsRevision' };

export default function SyllabusPage() {
  const syllabusState = useSyllabus();
  const subjectsState = useSubjects();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(null); // null, or { subject } = the form is open
  const [filter, setFilter] = useState('all');
  const formRef = useRef(null);

  const { syllabus } = syllabusState;
  const choices = useMemo(() => (syllabus ? subjectChoices(syllabus, subjectsState.subjects) : []), [syllabus, subjectsState.subjects]);

  // Opening the form from a subject far down the page: bring it into view.
  useEffect(() => {
    if (adding) formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [adding]);

  const header = (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-ink">Syllabus</h1>
      <p className="mt-1 text-sm text-muted">
        {syllabus?.syllabuses.length ? `${syllabusLabel(syllabus)} chapters. ` : 'Every chapter of your exam in one place. '}
        Tap a chapter&apos;s status to change it.
      </p>
    </div>
  );

  if (!syllabus) {
    return (
      <div className="space-y-4">
        {header}
        {syllabusState.status === 'error' ? (
          <Card className="space-y-3 text-center">
            <p className="text-ink-soft">{syllabusState.error}</p>
            <Button onClick={syllabusState.retry}>Try again</Button>
          </Card>
        ) : (
          <Card className="flex items-center justify-center gap-3 py-12 text-muted">
            <Spinner className="h-5 w-5 text-accent" /> Loading your syllabus…
          </Card>
        )}
      </div>
    );
  }

  const actions = {
    setStatus: syllabusState.setStatus,
    setHidden: syllabusState.setHidden,
    rename: syllabusState.rename,
    remove: syllabusState.remove,
  };
  const filterOptions = [
    { value: 'all', label: 'All' },
    ...CHAPTER_STATUSES.map((s) => ({ value: s.value, label: `${[s.emoji, s.label].filter(Boolean).join(' ')} (${syllabus.totals[COUNT_FIELD[s.value]]})` })),
  ];
  const sections = syllabus.sections.filter((section) => filter === 'all' || visibleChapters(section, { filter }).length > 0);
  const empty = syllabus.sections.length === 0;

  const addForm = adding && (
    <Card ref={formRef}>
      <h2 className="mb-3 text-lg font-bold text-ink">Add a chapter</h2>
      <AddChapterForm
        key={adding.subject ?? 'any'}
        subjects={choices}
        initialSubject={adding.subject}
        onSave={syllabusState.add}
        onClose={() => setAdding(null)}
      />
    </Card>
  );

  return (
    <div className="space-y-4">
      {header}

      {empty ? (
        <>
          {addForm || (
            <Card className="space-y-3 text-center" data-testid="syllabus-empty">
              <p className="text-3xl" aria-hidden="true">
                📚
              </p>
              <p className="font-semibold text-ink">No chapters yet</p>
              <p className="text-sm text-muted">
                Preparing for JEE or NEET? Add it as an exam (e.g. “JEE Main” or “NEET UG”) and the full chapter list appears here. For any other
                exam, add your chapters yourself.
              </p>
              <div className="flex flex-col gap-2">
                <Button onClick={() => setAdding({ subject: undefined })}>+ Add a chapter</Button>
                <Button variant="secondary" onClick={() => navigate('/settings', { state: { open: 'exams' } })}>
                  Go to my exams
                </Button>
              </div>
            </Card>
          )}
        </>
      ) : (
        <>
          <SyllabusOverview totals={syllabus.totals} />
          <Alert tone="error">{syllabusState.tapError}</Alert>
          {addForm || (
            <Button variant="secondary" className="w-full" onClick={() => setAdding({ subject: undefined })}>
              + Add a chapter
            </Button>
          )}
          <ChipPicker label="Show chapters" options={filterOptions} value={filter} onChange={setFilter} />
          {sections.length === 0 ? (
            <Card className="text-center text-sm text-muted" data-testid="filter-empty">
              No chapters are “{CHAPTER_STATUSES.find((s) => s.value === filter)?.label}” right now.
            </Card>
          ) : (
            sections.map((section) => (
              <SubjectSection
                key={section.subject}
                section={section}
                filter={filter}
                defaultOpen={syllabus.sections.length === 1}
                actions={actions}
                onAddChapter={(subject) => setAdding({ subject })}
              />
            ))
          )}
        </>
      )}

      <p className="flex gap-2 px-1 text-sm text-muted">
        <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />
        <span>Your supporters can see your syllabus: every chapter and its status, including the ones you hide (shown to them as hidden).</span>
      </p>
    </div>
  );
}
