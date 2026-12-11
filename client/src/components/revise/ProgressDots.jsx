// ●●○○ = 2 of 4 revisions done. Filled dots use the brand colour.
export default function ProgressDots({ done, total }) {
  return (
    <span className="inline-flex items-center gap-1" role="img" aria-label={`${done} of ${total} revisions done`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`h-2 w-2 rounded-full ${i < done ? 'bg-brand' : 'ring-1 ring-faint ring-inset'}`} />
      ))}
    </span>
  );
}
