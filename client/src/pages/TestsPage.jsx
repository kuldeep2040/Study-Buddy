// Tests tab: the student's mock tests.
//   + Add a mock test → the form (smart defaults from the last test)
//   Exam filter       → only when some tests are for an exam
//   Tile + graph      → last / best / average on the main tile, % over time (+ subject lines)
//   Your tests        → newest first; tap for details, Edit or delete
import { useMemo, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useMockTests } from '../hooks/useMockTests.js';
import { useExams } from '../hooks/useExams.js';
import { useSubjects } from '../hooks/useSubjects.js';
import { buildSummary, examFilterOptions, filterTests, formatPercent, previousTest } from '../utils/mockTests.js';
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
    <VStack gap={4}>
      <VStack gap={1}>
        <Heading level={1}>Tests</Heading>
        <Text as="p" display="block" color="secondary" textWrap="pretty">
          Log your mock tests and watch your scores climb.
        </Text>
      </VStack>

      {failed || loading ? (
        <Card className="main-tile">
          {failed ? (
            <VStack gap={3} hAlign="start">
              <Text>{mock.error || examsState.error || subjectsState.error}</Text>
              <Button
                variant="primary"
                label="Try again"
                onClick={() => {
                  mock.retry();
                  examsState.retry();
                  if (subjectsState.status === 'error') subjectsState.retry();
                }}
              />
            </VStack>
          ) : (
            <HStack gap={3} vAlign="center" hAlign="center" minHeight={160}>
              <Spinner className="h-5 w-5 text-(--color-icon-accent)" />
              <Text color="secondary">Loading your tests…</Text>
            </HStack>
          )}
        </Card>
      ) : (
        <>
          {adding ? (
            <Card>
              <VStack gap={4}>
                <Heading level={2}>Add a mock test</Heading>
                <MockTestForm {...formProps} onSave={add} onCancel={() => setAdding(false)} />
              </VStack>
            </Card>
          ) : (
            <Button
              variant="primary"
              size="lg"
              width="100%"
              label="+ Add a mock test"
              onClick={() => {
                setMessage('');
                setAdding(true);
              }}
            />
          )}
          {message && <Banner role="status" status="success" title={message} />}

          {tests.length === 0 ? (
            !adding && (
              <Card data-testid="tests-empty">
                <VStack gap={2}>
                  <Icon name="tests" className="h-8 w-8 text-(--color-icon-accent)" />
                  <Heading level={2}>No mock tests yet</Heading>
                  <Text as="p" display="block" color="secondary" textWrap="pretty">
                    After each mock, add your score here. You&apos;ll see a graph of your progress, subject by subject.
                  </Text>
                </VStack>
              </Card>
            )
          ) : (
            <>
              {filterOptions.length > 0 && <ChipPicker label="Show tests for" options={filterOptions} value={activeFilter} onChange={setFilter} />}
              {summary && <TestSummary summary={summary} />}
              {shown.length > 0 && <ScoreGraph tests={shown} />}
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

          <p className="flex gap-2 text-sm text-(--color-text-secondary)">
            <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Your supporters can see your mock tests (scores, subjects, mistakes, rank) and get a Telegram message when you add a recent one.</span>
          </p>
        </>
      )}
    </VStack>
  );
}
