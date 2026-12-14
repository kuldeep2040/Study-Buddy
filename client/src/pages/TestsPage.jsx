// Tests tab: the student's mock tests.
//   + Add a mock test → the form (smart defaults from the last test)
//   Exam filter       → only when some tests are for an exam
//   Tiles + graph     → last / best / average, % over time (+ subject lines)
//   Your tests        → newest first; tap for details, Edit or delete
import { useMemo, useState } from 'react';
import { useMockTests } from '../hooks/useMockTests.js';
import { useExams } from '../hooks/useExams.js';
import { useSubjects } from '../hooks/useSubjects.js';
import { buildSummary, examFilterOptions, filterTests, formatPercent, previousTest } from '../utils/mockTests.js';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Alert from '../components/ui/Alert.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import Icon from '../components/ui/Icon.jsx';
import ChipPicker from '../components/tests/ChipPicker.jsx';
import MockTestForm from '../components/tests/MockTestForm.jsx';
import MockTestList from '../components/tests/MockTestList.jsx';
import ScoreGraph from '../components/tests/ScoreGraph.jsx';
import TestSummary from '../components/tests/TestSummary.jsx';

/** "Added “Mock 4”: 61%, up 6 from your last test 📈" — or just the score. Never negative words. */
function addedMessage(test, allTests) {
  const previous = previousTest(test, allTests);
  const base = `Added “${test.name}”: ${formatPercent(test.percent)}`;
  if (previous && test.percent > previous.percent) return `${base}, up from ${formatPercent(previous.percent)} 📈`;
  return `${base}. Nice work logging it! 📝`;
}

export default function TestsPage() {
  const mock = useMockTests();
  const examsState = useExams();
  const subjectsState = useSubjects();
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState('all');
  const [message, setMessage] = useState('');

  const tests = mock.tests;
  const filterOptions = useMemo(() => examFilterOptions(tests ?? []), [tests]);
  const activeFilter = filterOptions.some((option) => option.value === filter) ? filter : 'all';
  const shown = useMemo(() => filterTests(tests ?? [], activeFilter), [tests, activeFilter]);
  const summary = useMemo(() => buildSummary(shown), [shown]);

  const loading = !tests || examsState.status === 'loading' || subjectsState.status === 'loading';
  const failed = (mock.status === 'error' && !tests) || examsState.status === 'error' || subjectsState.status === 'error';

  const formProps = { tests: tests ?? [], exams: examsState.exams, subjects: subjectsState.subjects };

  async function add(body) {
    const test = await mock.add(body);
    setAdding(false);
    setMessage(addedMessage(test, [...(tests ?? []), test]));
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Tests</h1>
        <p className="mt-1 text-sm text-muted">Log your mock tests and watch your scores climb.</p>
      </div>

      {failed ? (
        <Card className="space-y-3 text-center">
          <p className="text-ink-soft">{mock.error || examsState.error || subjectsState.error}</p>
          <Button
            onClick={() => {
              mock.retry();
              examsState.retry();
              if (subjectsState.status === 'error') subjectsState.retry();
            }}
          >
            Try again
          </Button>
        </Card>
      ) : loading ? (
        <Card className="flex items-center justify-center gap-3 py-12 text-muted">
          <Spinner className="h-5 w-5 text-accent" /> Loading your tests…
        </Card>
      ) : (
        <>
          {adding ? (
            <Card>
              <h2 className="mb-3 text-lg font-bold text-ink">Add a mock test</h2>
              <MockTestForm {...formProps} onSave={add} onCancel={() => setAdding(false)} />
            </Card>
          ) : (
            <Button
              size="lg"
              className="w-full"
              onClick={() => {
                setMessage('');
                setAdding(true);
              }}
            >
              + Add a mock test
            </Button>
          )}
          <Alert tone="success">{message}</Alert>

          {tests.length === 0 ? (
            !adding && (
              <Card className="space-y-2 text-center" data-testid="tests-empty">
                <p className="text-3xl" aria-hidden="true">
                  📝
                </p>
                <p className="font-semibold text-ink">No mock tests yet</p>
                <p className="text-sm text-muted">After each mock, add your score here. You&apos;ll see a graph of your progress, subject by subject.</p>
              </Card>
            )
          ) : (
            <>
              {filterOptions.length > 0 && <ChipPicker label="Show tests for" options={filterOptions} value={activeFilter} onChange={setFilter} />}
              {summary && <TestSummary summary={summary} />}
              {shown.length > 0 && (
                <Card>
                  <h2 className="mb-2 text-lg font-bold text-ink">Score trend</h2>
                  <ScoreGraph tests={shown} />
                </Card>
              )}
              <MockTestList
                tests={shown}
                allTests={tests}
                emptyText="No tests for this exam yet."
                renderEditor={(test, close) => (
                  <MockTestForm
                    {...formProps}
                    test={test}
                    onSave={async (body) => {
                      await mock.update(test.id, body);
                      close();
                    }}
                    onCancel={close}
                    onDelete={async () => {
                      await mock.remove(test.id);
                      close();
                    }}
                  />
                )}
              />
            </>
          )}

          <p className="flex gap-2 px-1 text-sm text-muted">
            <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Your supporters can see your mock tests (scores, subjects, mistakes, rank) and get a Telegram message when you add a recent one.</span>
          </p>
        </>
      )}
    </div>
  );
}
