// Supporter's read-only view of a student's syllabus: the same progress card and subject sections
// the student sees, with plain status pills (no dropdowns). Hidden chapters are shown crossed out and
// marked "hidden" (owner, 2026-12-17); they don't count in the progress. Re-checked every minute.
import { useCallback } from 'react';
import { getStudentSyllabus } from '../../api/supporter.js';
import { usePolledData } from '../../hooks/usePolledData.js';
import { overallUnitWords, syllabusLabel } from '../../utils/syllabus.js';
import Card from '../ui/Card.jsx';
import Spinner from '../ui/Spinner.jsx';
import SyllabusOverview from '../syllabus/SyllabusOverview.jsx';
import SubjectSection from '../syllabus/SubjectSection.jsx';
import GroupedSections from '../syllabus/GroupedSections.jsx';

export default function StudentSyllabus({ studentId, studentName }) {
  const fetchSyllabus = useCallback((options) => getStudentSyllabus(studentId, options), [studentId]);
  const { data: syllabus, status } = usePolledData(fetchSyllabus, { intervalMs: 60000, cacheKey: `supporter:${studentId}:syllabus` });

  return (
    <section className="space-y-3" aria-label="Syllabus" data-testid="student-syllabus">
      <h2 className="sr-only">Syllabus</h2>
      {!syllabus ? (
        <Card className="flex items-center justify-center gap-3 py-8 text-sm text-muted">
          {status === 'error' ? "Couldn't load the syllabus. It will try again shortly." : <><Spinner className="h-5 w-5 text-accent" /> Loading the syllabus…</>}
        </Card>
      ) : syllabus.sections.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">{studentName} hasn&apos;t set up a syllabus yet. Their chapters and progress will show up here.</p>
        </Card>
      ) : (
        <>
          {syllabus.syllabuses.length > 0 && <p className="px-1 text-sm text-muted">{syllabusLabel(syllabus)} {overallUnitWords(syllabus.sections).many}</p>}
          {(syllabus.totals.total > 0 || syllabus.totals.hidden > 0) && (
            <SyllabusOverview totals={syllabus.totals} title={`${studentName}'s progress`} items={overallUnitWords(syllabus.sections).many} />
          )}
          <GroupedSections
            sections={syllabus.sections}
            renderSection={(section) => <SubjectSection section={section} defaultOpen={syllabus.sections.length === 1} readOnly />}
          />
        </>
      )}
    </section>
  );
}
