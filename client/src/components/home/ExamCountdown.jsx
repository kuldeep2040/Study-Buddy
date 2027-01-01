// "JEE Main in 30 days" under the greeting.
import { Link } from '@astryxdesign/core/Link';
import { daysUntil } from '../../utils/format.js';
import Icon from '../ui/Icon.jsx';

const LINE = 'inline-flex items-center gap-1 text-sm text-(--color-text-secondary)';
const STRONG = 'font-semibold text-(--color-text-primary)';

export default function ExamCountdown({ examName, examDate }) {
  if (!examDate) return null;
  const days = daysUntil(examDate);
  const icon = <Icon name="calendar" className="h-4.5 w-4.5 shrink-0" />;

  if (days < 0) {
    return (
      <span className={LINE}>
        {icon}
        <Link href="/settings" type="inherit" weight="semibold" hasUnderline>
          Exam date passed · set the next one
        </Link>
      </span>
    );
  }

  const name = <strong className={STRONG}>{examName}</strong>;
  let text;
  if (days > 1) text = <>{name} in <strong className={`${STRONG} tabular-nums`}>{days}</strong> days</>;
  else if (days === 1) text = <>{name} is <strong className={STRONG}>tomorrow</strong>. You&apos;ve got this!</>;
  else text = <>{name} is <strong className={STRONG}>today</strong>. Good luck!</>;

  return (
    <p className={LINE}>
      {icon}
      <span>{text}</span>
    </p>
  );
}
