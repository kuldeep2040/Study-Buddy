// The student's status pill as a dropdown. Tap it → pick a status, or (below a line) the chapter's
// other actions: Hide (built-in chapters) or Rename / Delete (the student's own chapters).
// Closes on a pick, a tap outside, or Escape. Opens upward when there's no room below (bottom tab bar).
import { useEffect, useRef, useState } from 'react';
import { CHAPTER_STATUSES, unitWords } from '../../utils/syllabus.js';
import StatusChip from './StatusChip.jsx';

const MENU_HEIGHT = 300; // about the tallest menu (4 statuses + 2 actions), to decide up or down

export default function ChapterMenu({ chapter, unit, onPick, onHide, onRename, onDelete }) {
  const [open, setOpen] = useState(false);
  const [upward, setUpward] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  function toggle(event) {
    if (!open) {
      const { bottom } = event.currentTarget.getBoundingClientRect();
      setUpward(window.innerHeight - bottom < MENU_HEIGHT + 72); // 72 ≈ the bottom tab bar
    }
    setOpen((value) => !value);
  }

  const choose = (action) => () => {
    setOpen(false);
    action();
  };

  const isOwn = chapter.kind === 'custom';
  const item = 'flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-left text-sm font-semibold hover:bg-surface-2';

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${chapter.name}: ${CHAPTER_STATUSES.find((s) => s.value === chapter.status)?.label}. Change status`}
        onClick={toggle}
        // The button is 44px tall (tap target); the pill inside stays slim.
        className="-my-1 flex min-h-11 items-center"
        data-testid="status-chip"
        data-status={chapter.status}
      >
        <StatusChip status={chapter.status} withArrow />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={`${chapter.name} status`}
          className={`absolute right-0 z-30 w-60 rounded-2xl bg-surface p-1.5 shadow-lg shadow-black/10 ring-1 ring-line ${
            upward ? 'bottom-full mb-1' : 'top-full mt-1'
          }`}
          data-testid="chapter-menu"
        >
          {CHAPTER_STATUSES.map((status) => {
            const current = status.value === chapter.status;
            return (
              <button
                key={status.value}
                type="button"
                role="menuitemradio"
                aria-checked={current}
                onClick={choose(() => onPick(status.value))}
                className={`${item} ${current ? 'bg-surface-2 text-ink' : 'text-ink-soft'}`}
              >
                <span aria-hidden="true" className="w-5 text-center">
                  {status.emoji}
                </span>
                <span className="flex-1">{status.label}</span>
                {current && <span className="text-accent">✓</span>}
              </button>
            );
          })}
          <div className="my-1 border-t border-line" />
          {isOwn ? (
            <>
              <button type="button" role="menuitem" onClick={choose(onRename)} className={`${item} text-ink-soft`}>
                <span aria-hidden="true" className="w-5 text-center">✏️</span>
                Rename
              </button>
              <button type="button" role="menuitem" onClick={choose(onDelete)} className={`${item} text-danger hover:bg-danger-soft`}>
                <span aria-hidden="true" className="w-5 text-center">🗑️</span>
                Delete
              </button>
            </>
          ) : (
            <button type="button" role="menuitem" onClick={choose(onHide)} className={`${item} items-start py-2 text-ink-soft`}>
              <span aria-hidden="true" className="w-5 text-center">🙈</span>
              <span>
                Hide this {unitWords(unit).one}
                <span className="block text-xs font-normal text-muted">Not studying it? It won&apos;t count in your progress. Supporters see it as hidden.</span>
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
