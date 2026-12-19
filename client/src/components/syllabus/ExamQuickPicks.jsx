// "JEE Main · JEE Advanced · NEET UG · DSA Interview" chips under the exam name: one tap fills the name in.
// These names switch on the built-in chapter list on the Syllabus tab.
import { EXAM_QUICK_PICKS } from '../../utils/syllabus.js';

export default function ExamQuickPicks({ value, onPick, disabled = false }) {
  return (
    <div className="-mt-2" data-testid="exam-quick-picks">
      <div className="flex flex-wrap gap-x-2">
      {EXAM_QUICK_PICKS.map((name) => {
        const picked = value.trim().toLowerCase() === name.toLowerCase();
        return (
          <button
            key={name}
            type="button"
            disabled={disabled}
            aria-pressed={picked}
            onClick={() => onPick(name)}
            // 44px tall tap area, slim pill inside.
            className="flex min-h-11 items-center disabled:opacity-60"
          >
            <span
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition ${
                picked ? 'bg-brand text-white ring-brand' : 'bg-surface text-ink ring-line hover:bg-surface-2'
              }`}
            >
              {name}
            </span>
          </button>
        );
      })}
      </div>
      <p className="text-xs text-muted">JEE, NEET, DSA or “interview” in the name fills your Syllabus tab with its list.</p>
    </div>
  );
}
