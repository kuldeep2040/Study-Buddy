// A slim progress bar: done (green), needs revision (teal), in progress (yellow), the rest empty.
export default function SyllabusBar({ counts, className = 'h-2' }) {
  const part = (n) => (counts.total ? `${(n / counts.total) * 100}%` : '0%');
  return (
    <div className={`flex overflow-hidden rounded-full bg-surface-2 ${className}`} aria-hidden="true">
      <div className="bg-success" style={{ width: part(counts.done) }} />
      <div className="bg-accent-soft" style={{ width: part(counts.needsRevision) }} />
      <div className="bg-warn-line" style={{ width: part(counts.inProgress) }} />
    </div>
  );
}
