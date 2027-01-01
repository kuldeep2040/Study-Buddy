// Supporter's read-only view of a student's mock tests: the same tiles, graph and list the student
// sees on their Tests tab (readOnly: no Add, no Edit or delete). Re-checked every minute.
import { useCallback, useMemo, useState } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { getStudentMockTests } from '../../api/supporter.js';
import { usePolledData } from '../../hooks/usePolledData.js';
import { buildSummary, examFilterOptions, filterTests } from '../../utils/mockTests.js';
import TabStatus from './TabStatus.jsx';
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
    <section className="flex flex-col gap-4" aria-label="Mock tests" data-testid="student-mock-tests">
      <h2 className="sr-only">Mock tests</h2>
      {!tests ? (
        <TabStatus failed={status === 'error'} loadingText="Loading mock tests…" errorText="Couldn't load the mock tests. It will try again shortly." />
      ) : tests.length === 0 ? (
        <Card>
          <p className="text-(--color-text-secondary)">{studentName} hasn&apos;t added any mock tests yet. Their scores and progress will show up here.</p>
        </Card>
      ) : (
        <>
          {filterOptions.length > 0 && <ChipPicker label="Show tests for" options={filterOptions} value={activeFilter} onChange={setFilter} />}
          {summary && <TestSummary summary={summary} />}
          {shown.length > 0 && <ScoreGraph tests={shown} />}
          <MockTestList tests={shown} allTests={tests} title="Tests" readOnly emptyText="No tests for this exam yet." />
        </>
      )}
    </section>
  );
}
