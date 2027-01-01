// A row of pill buttons where exactly one is picked (like radio buttons): the exam in the form,
// the exam filter on the Tests tab. Scrolls sideways on small phones.
import { useEffect, useRef } from 'react';
import { Button } from '@astryxdesign/core/Button';

export default function ChipPicker({ label, options, value, onChange, disabled = false }) {
  const rowRef = useRef(null);

  // When it first shows, scroll the row sideways so the picked chip is visible (it may start far
  // to the right, e.g. "Dynamic Programming"). Sideways only: the page itself doesn't move.
  useEffect(() => {
    const row = rowRef.current;
    const chip = row?.querySelector('[aria-checked="true"]');
    if (!chip) return;
    const chipLeft = chip.offsetLeft - row.offsetLeft;
    if (chipLeft + chip.offsetWidth > row.scrollLeft + row.clientWidth) row.scrollLeft = chipLeft - 16;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    // flow-root + py/-my: room for the focus ring, without changing the gaps around the row (as in SubjectPicker)
    <div className="flow-root">
      <div ref={rowRef} role="radiogroup" aria-label={label} className="-mx-4 -my-1.5 flex gap-2 overflow-x-auto px-4 py-1.5 [scrollbar-width:none]">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Button
              key={option.value}
              className="shrink-0"
              size="sm"
              variant={selected ? 'chip-on' : 'chip'}
              role="radio"
              aria-checked={selected}
              isDisabled={disabled}
              onClick={() => onChange(option.value)}
              label={option.label}
            />
          );
        })}
      </div>
    </div>
  );
}
