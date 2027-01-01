// The latest boost on Home, as one slim line above the study tile (owner, 2027-01-01): seen at once,
// and Start stays on the screen. ♥ = reply "Thanks", a tap on the words opens all boosts (the bell).
// Only the LAST boost sent shows here; answered or hidden → the line goes, older ones wait under the bell.
import { Banner } from '@astryxdesign/core/Banner';
import { Card } from '@astryxdesign/core/Card';
import { IconButton } from '@astryxdesign/core/IconButton';
import { useBoosts } from '../../hooks/useBoosts.js';
import { timeAgo } from '../../utils/format.js';
import Icon from '../ui/Icon.jsx';

export default function BoostLine() {
  const { latest, replied, reply, open, isOpen } = useBoosts();
  // Takes the line's place for a few seconds (inside the popup when that's open).
  if (replied && !isOpen) return <Banner role="status" status="success" title={`Sent “${replied.text}” to ${replied.name} ✓`} />;
  if (!latest) return null;

  return (
    <Card padding={0} data-testid="boost-line">
      <div className="flex items-center pr-1.5">
        <button type="button" onClick={open} className="flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-(--radius-container) py-2 pl-3.5 text-left">
          <Icon name="bolt" className="h-6 w-6 shrink-0 text-(--color-text-warning)" />
          <span className="min-w-0">
            <span className="line-clamp-2 leading-snug font-semibold wrap-break-word">{latest.text}</span>
            <span className="block truncate text-sm text-(--color-text-secondary)">
              {latest.supporterName} · {timeAgo(latest.createdAt)}
            </span>
          </span>
        </button>
        <IconButton variant="ghost" onClick={() => reply(latest, { reply: 'thanks' })} label="Reply thanks" icon={<Icon name="heart" className="h-5 w-5" />} />
      </div>
    </Card>
  );
}
