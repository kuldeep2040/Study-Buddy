// Syllabus tab: every chapter of the student's exam with a one-tap status chip.
//   JEE / NEET / DSA / interview in an exam name → the built-in list appears by itself (server decides).
//   Any exam → the round + button (bottom right) opens a popup to add the student's own chapters.
//   Overview tile (its four numbers are the status filter) · search · one section per subject (tap to open).
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useSyllabus } from '../hooks/useSyllabus.js';
import { useSubjects } from '../hooks/useSubjects.js';
import { overallUnitWords, statusInfo, subjectChoices, syllabusLabel, visibleChapters } from '../utils/syllabus.js';
import Spinner from '../components/ui/Spinner.jsx';
import Icon from '../components/ui/Icon.jsx';
import SyllabusOverview from '../components/syllabus/SyllabusOverview.jsx';
import SubjectSection from '../components/syllabus/SubjectSection.jsx';
import GroupedSections from '../components/syllabus/GroupedSections.jsx';
import AddChapterPopup from '../components/syllabus/AddChapterPopup.jsx';
import SyllabusSearch from '../components/syllabus/SyllabusSearch.jsx';
import SyllabusHint from '../components/syllabus/SyllabusHint.jsx';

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
    <VStack gap={1}>
      <Heading level={1}>Syllabus</Heading>
      <Text as="p" display="block" color="secondary" textWrap="pretty">
        {syllabus?.syllabuses.length ? `${syllabusLabel(syllabus)} ${words.many}. ` : 'Every chapter of your exam in one place. '}
        Tap a {words.one}&apos;s status to change it.
      </Text>
    </VStack>
  );

  if (!syllabus) {
    return (
      <VStack gap={4}>
        {header}
        <Card className="main-tile">
          {syllabusState.status === 'error' ? (
            <VStack gap={3} hAlign="start">
              <Text>{syllabusState.error}</Text>
              <Button variant="primary" label="Try again" onClick={syllabusState.retry} />
            </VStack>
          ) : (
            // About as tall as the loaded tile, so the page doesn't jump
            <HStack gap={3} vAlign="center" hAlign="center" minHeight={228}>
              <Spinner className="h-5 w-5 text-(--color-icon-accent)" />
              <Text color="secondary">Loading your syllabus…</Text>
            </HStack>
          )}
        </Card>
      </VStack>
    );
  }

  const actions = {
    setStatus: syllabusState.setStatus,
    setHidden: syllabusState.setHidden,
    rename: syllabusState.rename,
    remove: syllabusState.remove,
  };
  // A DSA section says "question"; the form follows the subject picked in it.
  const unitOf = (subject) => syllabus.sections.find((s) => s.subject.toLowerCase() === subject.trim().toLowerCase())?.unit;
  const narrowing = filter !== 'all' || query.trim() !== '';
  const sections = syllabus.sections.filter((section) => !narrowing || visibleChapters(section, { filter, query }).length > 0);
  const statusLabel = statusInfo(filter).label;
  const empty = syllabus.sections.length === 0;

  return (
    // pb-16: the last card can scroll up clear of the round + button
    <VStack gap={4} className="pb-16">
      {header}

      {empty ? (
        <Card data-testid="syllabus-empty">
          <VStack gap={3}>
            <Icon name="syllabus" className="h-8 w-8 text-(--color-icon-accent)" />
            <Heading level={2}>No chapters yet</Heading>
            <Text as="p" display="block" color="secondary" textWrap="pretty">
              Preparing for JEE, NEET or a DSA interview? Add it as an exam (e.g. “JEE Main”, “NEET UG” or “DSA Interview”) and the full list
              appears here. For any other exam, add your chapters yourself.
            </Text>
            <Button variant="primary" label="+ Add a chapter" onClick={() => setAdding({ subject: undefined })} />
            <Button label="Go to my exams" onClick={() => navigate('/settings', { state: { open: 'exams' } })} />
          </VStack>
        </Card>
      ) : (
        <>
          {syllabus.totals.total > 0 || syllabus.totals.hidden > 0 ? (
            <SyllabusOverview totals={syllabus.totals} items={words.many} filter={filter} onFilter={setFilter} />
          ) : (
            syllabus.syllabuses.length === 0 && <SyllabusHint />
          )}
          {syllabusState.tapError && <Banner role="alert" status="error" title={syllabusState.tapError} />}
          <SyllabusSearch value={query} onChange={setQuery} placeholder={`Search ${words.many}`} />
          {sections.length === 0 ? (
            <VStack hAlign="start" data-testid="filter-empty">
              {query.trim() ? (
                <>
                  <Text color="secondary">
                    No {words.many} match “{query.trim()}”{filter !== 'all' && ` among “${statusLabel}”`}.
                  </Text>
                  <Button variant="ghost" className="-ml-4 text-(--color-text-accent)!" label="Clear search" onClick={() => setQuery('')} />
                </>
              ) : (
                <Text color="secondary">
                  No {words.many} are “{statusLabel}” right now.
                </Text>
              )}
            </VStack>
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

      <p className="flex gap-2 text-sm text-(--color-text-secondary)">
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
    </VStack>
  );
}
