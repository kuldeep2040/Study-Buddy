// "Your tests": newest first. Each row: name, date · exam · marks, and the percent. Tap a row for
// its details; the student also gets Edit (the form opens in place of the row). `readOnly` = supporter.
import { useState } from 'react';
import { friendlyDay } from '../../utils/format.js';
import { formatMarks, formatPercent, previousTest } from '../../utils/mockTests.js';
import Card from '../ui/Card.jsx';
import Button from '../ui/Button.jsx';
import MockTestDetails from './MockTestDetails.jsx';

function MockTestRow({ test, allTests, readOnly, onEdit }) {
  const [open, setOpen] = useState(false);
  const meta = [friendlyDay(test.date), test.examName, `${formatMarks(test.score)}/${formatMarks(test.maxScore)}`].filter(Boolean).join(' · ');
  return (
    <li className="py-1" data-testid="test-row" data-test-name={test.name}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex min-h-12 w-full items-center gap-3 rounded-xl text-left">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-ink">{test.name}</span>
          <span className="block truncate text-sm text-muted">{meta}</span>
        </span>
        <span className="shrink-0 text-lg font-bold text-ink tabular-nums">{formatPercent(test.percent)}</span>
      </button>
      {open && (
        <div className="mb-2 space-y-3 rounded-2xl bg-surface-2 p-3">
          <MockTestDetails test={test} previous={previousTest(test, allTests)} />
          {!readOnly && (
            <Button variant="secondary" className="w-full" onClick={onEdit}>
              Edit or delete
            </Button>
          )}
        </div>
      )}
    </li>
  );
}

export default function MockTestList({ tests, allTests = tests, title = 'Your tests', readOnly = false, renderEditor, emptyText }) {
  const [editingId, setEditingId] = useState(null);
  return (
    <Card data-testid="test-list">
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      {tests.length === 0 ? (
        <p className="mt-2 text-sm text-muted">{emptyText}</p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {tests.map((test) =>
            editingId === test.id && renderEditor ? (
              <li key={test.id} className="py-3">
                {renderEditor(test, () => setEditingId(null))}
              </li>
            ) : (
              <MockTestRow key={test.id} test={test} allTests={allTests} readOnly={readOnly} onEdit={() => setEditingId(test.id)} />
            ),
          )}
        </ul>
      )}
    </Card>
  );
}
