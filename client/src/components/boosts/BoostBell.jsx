// The bell in the top bar (students, every page): a number while boosts are waiting; tap → all boosts.
import { IconButton } from '@astryxdesign/core/IconButton';
import { useBoosts } from '../../hooks/useBoosts.js';
import Icon from '../ui/Icon.jsx';

export default function BoostBell() {
  const { total, open } = useBoosts();
  return (
    <span className="relative inline-flex">
      <IconButton
        variant="ghost"
        onClick={open}
        label={total > 0 ? `Boosts: ${total} new` : 'Boosts'}
        tooltip="Boosts"
        icon={<Icon name="bell" className="h-5 w-5" />}
        data-testid="boost-bell"
      />
      {total > 0 && (
        <span
          aria-hidden="true"
          data-testid="boost-count"
          className="pointer-events-none absolute top-1 right-0.5 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-(--color-error) px-1 text-[0.6875rem] leading-none font-bold text-(--color-on-error) tabular-nums"
        >
          {total > 9 ? '9+' : total}
        </span>
      )}
    </span>
  );
}
