// Tappable subject chips with a colour dot, in one row that scrolls sideways on small phones.
// Exactly one is selected (like radio buttons). `end` (Home's "✏️ Edit") is pinned at the right end
// of the row: the chips scroll sideways underneath it (owner, 2026-12-20).
// With many chips (the 16 DSA topics) the picked one is scrolled into view when it first shows.
import { useEffect, useRef } from 'react';
import { subjectColor } from '../../utils/subjectColors.js';

export default function SubjectPicker({ subjects, value, onChange, end, label = 'Subject', disabled = false }) {
  const rowRef = useRef(null);
  const hasSubjects = subjects.length > 0;
  useEffect(() => {
    const row = rowRef.current;
    const chip = row?.querySelector('[aria-checked="true"]');
    if (!chip) return;
    const chipLeft = chip.offsetLeft - row.offsetLeft;
    if (chipLeft + chip.offsetWidth > row.scrollLeft + row.clientWidth) row.scrollLeft = chipLeft - 16; // sideways only
  }, [hasSubjects]);

  return (
    // -mx-4 px-4: the row can scroll to the screen edge while lining up with the cards
    <div className="-mx-4 flex items-start">
      <div
        ref={rowRef}
        role="radiogroup"
        aria-label={label}
        className={`flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1 pl-4 [scrollbar-width:none] ${end ? 'pr-2' : 'pr-4'}`}
      >
        {subjects.map((subject) => {
          const selected = subject.name === value;
          return (
            <button
              key={subject.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onChange(subject.name)}
              className={`flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition disabled:opacity-60 ${
                selected ? 'bg-brand text-white shadow-sm' : 'bg-surface text-ink ring-1 ring-line ring-inset hover:bg-surface-2'
              }`}
            >
              {!selected && (
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: subjectColor(subject.name) }} aria-hidden="true" />
              )}
              {subject.name}
            </button>
          );
        })}
      </div>
      {end && (
        // The soft fade on its left shows that more chips are hidden behind it.
        <div className="relative shrink-0 pr-4 before:pointer-events-none before:absolute before:inset-y-0 before:-left-6 before:w-6 before:bg-gradient-to-l before:from-page before:to-transparent">
          {end}
        </div>
      )}
    </div>
  );
}
