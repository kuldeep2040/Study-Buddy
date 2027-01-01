// The status pill: an icon and a word (utils/syllabus.js). "Not done" is only an outline, so in a long
// list your eye goes to what you've already worked on.
// Display only. The student's pill sits inside ChapterMenu (a dropdown); the supporter sees just this.
import { statusInfo } from '../../utils/syllabus.js';
import Icon from '../ui/Icon.jsx';

const STYLES = {
  'not-done': 'text-(--color-text-secondary) ring-(--color-border)',
  'in-progress': 'bg-(--color-warning-muted) text-(--color-on-warning-muted) ring-transparent',
  done: 'bg-(--color-success-muted) text-(--color-on-success-muted) ring-transparent',
  'needs-revision': 'text-(--color-text-accent) ring-(--color-text-accent)',
};

export default function StatusChip({ status, withArrow = false }) {
  const info = statusInfo(status);
  return (
    <span
      className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-medium whitespace-nowrap ring-1 ring-inset ${STYLES[info.value]}`}
      data-status={info.value}
    >
      <Icon name={info.icon} className="h-4 w-4 max-[359px]:hidden" />
      {info.label}
      {withArrow && <Icon name="chevron" className="-mr-1 h-4 w-4 rotate-90" />}
    </span>
  );
}
