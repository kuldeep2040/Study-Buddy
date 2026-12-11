// "2 days late" — a calm amber tag (encouraging, not alarming).
export default function LateBadge({ days }) {
  if (!days) return null;
  return (
    <span className="rounded-full bg-warn-soft px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-warn-ink">
      {days === 1 ? '1 day late' : `${days} days late`}
    </span>
  );
}
