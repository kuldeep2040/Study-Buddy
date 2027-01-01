// Tappable subject chips with a colour dot, in one row that scrolls sideways on small phones.
// Exactly one is selected (like radio buttons). `end` (Home's "Edit") is pinned at the right end
// of the row: the chips scroll sideways underneath it (owner, 2026-12-20).
// `noDot` on a subject: a chip that isn't a subject ("+ Other subject").
// With many chips (the 16 DSA topics) the picked one is scrolled into view when it first shows.
import { useEffect, useRef } from 'react';
import { Button } from '@astryxdesign/core/Button';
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
    // -mx-4 px-4: the row can scroll to the edge of the sheet while lining up with what's in it.
    // mask: the chips fade out before "Edit", which shows that there are more of them.
    // py-1.5 -my-1.5: room for the focus ring, which the scrolling row would cut off.
    // flow-root: keeps that -my inside, so it can't eat the gap to whatever comes next on a page.
    <div className="flow-root">
      <div className="-mx-4 -my-1.5 flex items-start">
        <div
          ref={rowRef}
          role="radiogroup"
          aria-label={label}
          className={`flex min-w-0 flex-1 gap-2 overflow-x-auto py-1.5 pl-4 [scrollbar-width:none] ${end ? 'pr-6 [mask-image:linear-gradient(to_left,transparent,black_24px)]' : 'pr-4'}`}
        >
          {subjects.map((subject) => {
            const selected = subject.name === value;
            return (
              <Button
                key={subject.id}
                className="shrink-0"
                size="sm"
                variant={selected ? 'chip-on' : 'chip'}
                role="radio"
                aria-checked={selected}
                isDisabled={disabled}
                onClick={() => onChange(subject.name)}
                label={subject.name}
                icon={
                  selected || subject.noDot ? undefined : (
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: subjectColor(subject.name) }} aria-hidden="true" />
                  )
                }
              />
            );
          })}
        </div>
        {end && <div className="shrink-0 py-1.5 pr-1">{end}</div>}
      </div>
    </div>
  );
}
