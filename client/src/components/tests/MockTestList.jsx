// "Your tests": newest first. Each row: name, date · exam · marks, and the percent. Tap a row for
// its details; the student also gets Edit (the form opens in place of the row). `readOnly` = supporter.
import { useId, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { friendlyDay } from '../../utils/format.js';
import { formatMarks, formatPercent, previousTest } from '../../utils/mockTests.js';
import Icon from '../ui/Icon.jsx';
import MockTestDetails from './MockTestDetails.jsx';

function MockTestRow({ test, allTests, readOnly, onEdit }) {
  const [open, setOpen] = useState(false);
  const contentId = useId();
  const meta = [friendlyDay(test.date), test.examName, `${formatMarks(test.score)}/${formatMarks(test.maxScore)}`].filter(Boolean).join(' · ');
  return (
    <li data-testid="test-row" data-test-name={test.name}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-(--radius-container) px-4 py-3 text-left hover:bg-(--color-background-muted)/50 focus-visible:-outline-offset-2"
      >
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="font-semibold wrap-break-word">{test.name}</span>
          <span className="text-sm wrap-break-word text-(--color-text-secondary)">{meta}</span>
        </span>
        <span className="shrink-0 font-(family-name:--font-family-heading) text-base font-bold">{formatPercent(test.percent)}</span>
        <Icon name="chevron" className={`h-5 w-5 shrink-0 text-(--color-icon-secondary) ${open ? '-rotate-90' : 'rotate-90'}`} />
      </button>
      <div id={contentId} hidden={!open} className="px-4 pt-1 pb-4">
        {open && (
          <VStack gap={4}>
            <MockTestDetails test={test} previous={previousTest(test, allTests)} />
            {!readOnly && <Button width="100%" label="Edit or delete" onClick={onEdit} />}
          </VStack>
        )}
      </div>
    </li>
  );
}

export default function MockTestList({ tests, allTests = tests, title = 'Your tests', readOnly = false, renderEditor, emptyText }) {
  const [editingId, setEditingId] = useState(null);
  return (
    <VStack as="section" gap={3} data-testid="test-list">
      <Heading level={2}>{title}</Heading>
      {tests.length === 0 ? (
        <Card>
          <Text color="secondary">{emptyText}</Text>
        </Card>
      ) : (
        <Card padding={0}>
          <ul className="divide-y divide-(--color-border)">
            {tests.map((test) =>
              editingId === test.id && renderEditor ? (
                <li key={test.id} className="p-4">
                  {renderEditor(test, () => setEditingId(null))}
                </li>
              ) : (
                <MockTestRow key={test.id} test={test} allTests={allTests} readOnly={readOnly} onEdit={() => setEditingId(test.id)} />
              ),
            )}
          </ul>
        </Card>
      )}
    </VStack>
  );
}
