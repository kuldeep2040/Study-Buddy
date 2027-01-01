// A slim progress bar, one blue in three strengths: done (full), needs revision (middle),
// in progress (light), the rest empty. Decoration: the same numbers are always written next to it.
export default function SyllabusBar({ counts }) {
  const part = (n) => ({ width: counts.total ? `${(n / counts.total) * 100}%` : '0%' });
  return (
    <div className="flex h-2 w-full overflow-hidden rounded-full bg-(--color-track)" aria-hidden="true">
      <div className="bg-(--color-icon-accent)" style={part(counts.done)} />
      <div className="bg-(--color-icon-accent)/65" style={part(counts.needsRevision)} />
      <div className="bg-(--color-icon-accent)/35" style={part(counts.inProgress)} />
    </div>
  );
}
