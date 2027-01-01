// The buttons under a running timer. Which ones show depends on the phase:
//   studying / focus → Pause · End
//   paused           → Resume · End
//   break            → Skip break · End
//   break-over       → Start round N · End
import { Button } from '@astryxdesign/core/Button';
import Icon from '../ui/Icon.jsx';

const play = <Icon name="play" className="h-5 w-5" />;

export default function TimerControls({ view, busy, onPause, onResume, onStop, large = false }) {
  const size = large ? 'lg' : 'md';
  const shape = `min-w-max flex-1 ${large ? 'landscape:w-full landscape:flex-none' : ''}`;
  const main = {
    paused: { variant: 'primary', label: 'Resume', icon: play, onClick: onResume },
    break: { variant: 'secondary', label: 'Skip break', onClick: onResume },
    'break-over': { variant: 'primary', label: `Start round ${view.nextRoundLabel}`, icon: play, onClick: onResume },
  }[view.phase] ?? { variant: 'secondary', label: 'Pause', icon: <Icon name="pause" className="h-5 w-5" />, onClick: onPause };

  return (
    <div className={`flex w-full gap-3 ${large ? 'landscape:flex-col' : ''}`}>
      <Button size={size} className={shape} isLoading={busy} {...main} />
      <Button variant="destructive" size={size} className={shape} isDisabled={busy} onClick={onStop} label="End" icon={<Icon name="stop" className="h-4 w-4" />} />
    </div>
  );
}
