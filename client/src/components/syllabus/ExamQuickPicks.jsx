// "JEE Main · JEE Advanced · NEET UG · DSA Interview" chips under the exam name: one tap fills the name in.
// These names switch on the built-in chapter list on the Syllabus tab.
import { Button } from '@astryxdesign/core/Button';
import { EXAM_QUICK_PICKS } from '../../utils/syllabus.js';

export default function ExamQuickPicks({ value, onPick, disabled = false }) {
  return (
    <div className="grid gap-2" data-testid="exam-quick-picks">
      <div className="flex flex-wrap gap-2">
        {EXAM_QUICK_PICKS.map((name) => {
          const picked = value.trim().toLowerCase() === name.toLowerCase();
          return <Button key={name} size="sm" variant={picked ? 'chip-on' : 'chip'} isDisabled={disabled} aria-pressed={picked} onClick={() => onPick(name)} label={name} />;
        })}
      </div>
      <p className="text-sm text-(--color-text-secondary)">JEE, NEET, DSA or “interview” in the name fills your Syllabus tab with its list.</p>
    </div>
  );
}
