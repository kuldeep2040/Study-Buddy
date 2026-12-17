// Supporter's read-only view of a student's mock tests: the same tiles, graph and list the student
// sees on their Tests tab (readOnly: no Add, no Edit or delete). Re-checked every minute.
import { useCallback, useMemo, useState } from 'react';
import { getStudentMockTests } from '../../api/supporter.js';
import { usePolledData } from '../../hooks/usePolledData.js';
import { buildSummary, examFilterOptions, filterTests } from '../../utils/mockTests.js';
import Card from '../ui/Card.jsx';
import Spinner from '../ui/Spinner.jsx';
import ChipPicker from '../tests/ChipPicker.jsx';
import TestSummary from '../tests/TestSummary.jsx';
import ScoreGraph from '../tests/ScoreGraph.jsx';
import MockTestList from '../tests/MockTestList.jsx';

export default function StudentMockTests({ studentId, studentName }) {
  const fetchTests = useCallback((options) => getStudentMockTests(studentId, options), [studentId]);
  const { data: tests, status } = usePolledData(fetchTests, { intervalMs: 60000, cacheKey: `supporter:${studentId}:mockTests` });
  const [filter, setFilter] = useState('all');

  const filterOptions = useMemo(() => examFilterOptions(tests ?? []), [tests]);
  const activeFilter = filterOptions.some((option) => option.value === filter) ? filter : 'all';
  const shown = useMemo(() => filterTests(tests ?? [], activeFilter), [tests, activeFilter]);
  const summary = useMemo(() => buildSummary(shown), [shown]);

  return (
    <section className="space-y-3" aria-label="Mock tests" data-testid="student-mock-tests">
      <h2 className="sr-only">Mock tests</h2>
      {!tests ? (
        <Card className="flex items-center justify-center gap-3 py-8 text-sm text-muted">
          {status === 'error' ? "Couldn't load the mock tests. It will try again shortly." : <><Spinner className="h-5 w-5 text-accent" /> Loading mock tests…</>}
        </Card>
      ) : tests.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">{studentName} hasn&apos;t added any mock tests yet. Their scores and progress will show up here.</p>
        </Card>
      ) : (
        <>
          {filterOptions.length > 0 && <ChipPicker label="Show tests for" options={filterOptions} value={activeFilter} onChange={setFilter} />}
          {summary && <TestSummary summary={summary} />}
          {shown.length > 0 && (
            <Card>
              <h3 className="mb-2 text-base font-bold text-ink">Score trend</h3>
              <ScoreGraph tests={shown} />
            </Card>
          )}
          <MockTestList tests={shown} allTests={tests} title="Tests" readOnly emptyText="No tests for this exam yet." />
        </>
      )}
    </section>
  );
}
