// One line describing what a linked student is doing right now, for the supporter's screens:
// "Studying Physics · 0:25:09", "Physics · Focus round 2/4 · 12:30 left", "Paused · Physics",
// "On a break · 3:12 left", "Break over · back soon". Same maths as the student's own timer.
import { formatClock } from '../../utils/format.js';
import { formatCountdown } from '../../utils/timerView.js';
import Icon from '../ui/Icon.jsx';

function liveStatus(subject, view) {
  switch (view.phase) {
    case 'paused':
      return { icon: 'pause', text: `Paused · ${subject} · ${formatClock(view.studiedMs)} studied` };
    case 'break':
      return { icon: 'clock', text: `${view.label} · ${subject} · ${formatCountdown(view.displayMs)} left` };
    case 'break-over':
      return { icon: 'clock', text: `Break over · ${subject} · starting round ${view.nextRoundLabel} soon` };
    case 'focus':
      return { icon: 'play', live: true, text: `${subject} · ${view.label} · ${formatCountdown(view.displayMs)} left` };
    default:
      return { icon: 'play', live: true, text: `Studying ${subject} · ${formatClock(view.studiedMs)}` };
  }
}

export default function LiveStatusText({ subject, view }) {
  if (!view) {
    return (
      <p className="text-sm text-(--color-text-secondary)" data-testid="live-status">
        Not studying right now
      </p>
    );
  }
  const { icon, live, text } = liveStatus(subject, view);
  return (
    <p className={`flex items-start gap-1.5 text-sm font-semibold ${live ? 'text-(--color-text-accent)' : ''}`} data-testid="live-status" role="timer">
      <Icon name={icon} className="mt-0.5 h-4 w-4 shrink-0" />
      <span className="min-w-0 wrap-break-word tabular-nums">{text}</span>
    </p>
  );
}
