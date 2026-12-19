// Syllabus tab: every chapter of the student's exam with a one-tap status chip.
//   JEE / NEET / DSA / interview in an exam name → the built-in list appears by itself (server decides).
//   Any exam → the round + button (bottom right) opens a popup to add the student's own chapters.
//   Overview card · search · status filter · one section per subject (tap to open).
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSyllabus } from '../hooks/useSyllabus.js';
import { useSubjects } from '../hooks/useSubjects.js';
import { CHAPTER_STATUSES, overallUnitWords, subjectChoices, syllabusLabel, visibleChapters } from '../utils/syllabus.js';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Alert from '../components/ui/Alert.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import Icon from '../components/ui/Icon.jsx';
import ChipPicker from '../components/tests/ChipPicker.jsx';
import SyllabusOverview from '../components/syllabus/SyllabusOverview.jsx';
import SubjectSection from '../components/syllabus/SubjectSection.jsx';
import GroupedSections from '../components/syllabus/GroupedSections.jsx';
import AddChapterPopup from '../components/syllabus/AddChapterPopup.jsx';
import SyllabusSearch from '../components/syllabus/SyllabusSearch.jsx';
import SyllabusHint from '../components/syllabus/SyllabusHint.jsx';

const COUNT_FIELD = { 'not-done': 'notDone', 'in-progress': 'inProgress', done: 'done', 'needs-revision': 'needsRevision' };

export default function SyllabusPage() {
  const syllabusState = useSyllabus();
  const subjectsState = useSubjects();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(null); // null, or { subject } = the add popup is open
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState(''); // the search box

  const { syllabus } = syllabusState;
  const words = overallUnitWords(syllabus?.sections ?? []); // chapters, questions (DSA) or topics (both)
  const choices = useMemo(() => (syllabus ? subjectChoices(syllabus, subjectsState.subjects) : []), [syllabus, subjectsState.subjects]);

  const header = (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-ink">Syllabus</h1>
      <p className="mt-1 text-sm text-muted">
        {syllabus?.syllabuses.length ? `${syllabusLabel(syllabus)} ${words.many}. ` : 'Every chapter of your exam in one place. '}
        Tap a {words.one}&apos;s status to change it.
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
  // A DSA section says "question"; the form follows the subject picked in it.
  const unitOf = (subject) => syllabus.sections.find((s) => s.subject.toLowerCase() === subject.trim().toLowerCase())?.unit;
  const narrowing = filter !== 'all' || query.trim() !== '';
  const sections = syllabus.sections.filter((section) => !narrowing || visibleChapters(section, { filter, query }).length > 0);
  const statusLabel = CHAPTER_STATUSES.find((s) => s.value === filter)?.label;
  const empty = syllabus.sections.length === 0;

  return (
    // pb-16: the last card can scroll up clear of the round + button
    <div className="space-y-4 pb-16">
      {header}

      {empty ? (
        <Card className="space-y-3 text-center" data-testid="syllabus-empty">
          <p className="text-3xl" aria-hidden="true">
            📚
          </p>
          <p className="font-semibold text-ink">No chapters yet</p>
          <p className="text-sm text-muted">
            Preparing for JEE, NEET or a DSA interview? Add it as an exam (e.g. “JEE Main”, “NEET UG” or “DSA Interview”) and the full list
            appears here. For any other exam, add your chapters yourself.
          </p>
          <div className="flex flex-col gap-2">
            <Button onClick={() => setAdding({ subject: undefined })}>+ Add a chapter</Button>
            <Button variant="secondary" onClick={() => navigate('/settings', { state: { open: 'exams' } })}>
              Go to my exams
            </Button>
          </div>
        </Card>
      ) : (
        <>
          {syllabus.totals.total > 0 || syllabus.totals.hidden > 0 ? (
            <SyllabusOverview totals={syllabus.totals} items={words.many} />
          ) : (
            syllabus.syllabuses.length === 0 && <SyllabusHint />
          )}
          <Alert tone="error">{syllabusState.tapError}</Alert>
          <SyllabusSearch value={query} onChange={setQuery} placeholder={`Search ${words.many}`} />
          <ChipPicker label={`Show ${words.many}`} options={filterOptions} value={filter} onChange={setFilter} />
          {sections.length === 0 ? (
            <Card className="text-center text-sm text-muted" data-testid="filter-empty">
              {query.trim() ? (
                <>
                  No {words.many} match “{query.trim()}”{filter !== 'all' && ` among “${statusLabel}”`}.{' '}
                  <button type="button" onClick={() => setQuery('')} className="min-h-11 font-semibold text-accent">
                    Clear search
                  </button>
                </>
              ) : (
                <>No {words.many} are “{statusLabel}” right now.</>
              )}
            </Card>
          ) : (
            <GroupedSections
              sections={sections}
              renderSection={(section) => (
                <SubjectSection
                  section={section}
                  filter={filter}
                  query={query}
                  defaultOpen={syllabus.sections.length === 1}
                  actions={actions}
                  onAddChapter={(subject) => setAdding({ subject })}
                />
              )}
            />
          )}
        </>
      )}

      <p className="flex gap-2 px-1 text-sm text-muted">
        <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />
        <span>Your supporters can see your syllabus: every {words.one} and its status, including the ones you hide (shown to them as hidden).</span>
      </p>

      <AddChapterPopup
        adding={adding}
        onOpen={() => setAdding({ subject: undefined })}
        onClose={() => setAdding(null)}
        words={words}
        unitOf={unitOf}
        subjects={choices}
        onSave={syllabusState.add}
      />
    </div>
  );
}
