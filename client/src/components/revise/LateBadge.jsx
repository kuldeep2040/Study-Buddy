// "2 days late": a calm amber tag (encouraging, not alarming). `onTile` = on the sky-blue tile: there
// it's white, because amber would get lost on the yellow and peach days.
export default function LateBadge({ days, onTile = false }) {
  if (!days) return null;
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-sm font-medium whitespace-nowrap text-(--color-text-warning) ${onTile ? 'bg-(--color-background-popover)' : 'bg-(--color-warning-muted)'}`}
    >
      {days === 1 ? '1 day late' : `${days} days late`}
    </span>
  );
}
