// The status pill: ❌ Not done · ⏳ In progress · ✅ Done · 🔁 Needs revision (emojis in utils/syllabus.js).
// Display only. The student's pill sits inside ChapterMenu (a dropdown); the supporter sees just this.
import { statusInfo } from '../../utils/syllabus.js';
import Icon from '../ui/Icon.jsx';

const STYLES = {
  'not-done': 'bg-surface-2 text-muted ring-line',
  'in-progress': 'bg-warn-soft text-warn-ink ring-warn-line',
  done: 'bg-success-soft text-success ring-success-line',
  'needs-revision': 'bg-brand-soft text-accent ring-brand-line',
};

export default function StatusChip({ status, withArrow = false }) {
  const info = statusInfo(status);
  return (
    <span
      className={`inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-semibold whitespace-nowrap ring-1 ${STYLES[info.value]}`}
      data-status={info.value}
    >
      {info.emoji && <span aria-hidden="true">{info.emoji}</span>}
      {info.label}
      {withArrow && <Icon name="chevron" className="-mr-1 h-3.5 w-3.5 rotate-90" />}
    </span>
  );
}
