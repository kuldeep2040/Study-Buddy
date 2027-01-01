// Daily study goal: quick presets + fine-tune in 15-minute steps. Value is in minutes.
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { formatDuration } from '../../utils/format.js';
import Icon from '../ui/Icon.jsx';

const PRESETS = [120, 180, 240, 300, 360, 480];
const MIN = 15;
const MAX = 960;
const STEP = 15;

export default function GoalPicker({ value, onChange }) {
  const change = (by) => onChange(Math.min(MAX, Math.max(MIN, value + by)));

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-center gap-2 min-[360px]:gap-4">
        <IconButton label="15 minutes less" isDisabled={value <= MIN} onClick={() => change(-STEP)} icon={<Icon name="minus" className="h-5 w-5" />} />
        <p className="w-32 text-center font-(family-name:--font-family-heading) text-2xl font-bold tracking-tight" aria-live="polite">
          {formatDuration(value)}
        </p>
        <IconButton label="15 minutes more" isDisabled={value >= MAX} onClick={() => change(STEP)} icon={<Icon name="plus" className="h-5 w-5" />} />
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {PRESETS.map((minutes) => (
          <Button
            key={minutes}
            size="sm"
            variant={value === minutes ? 'chip-on' : 'chip'}
            aria-pressed={value === minutes}
            onClick={() => onChange(minutes)}
            label={formatDuration(minutes)}
          />
        ))}
      </div>
    </div>
  );
}
