// ●●○○ = 2 of 4 revisions done.
export default function ProgressDots({ done, total }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1" role="img" aria-label={`${done} of ${total} revisions done`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`h-2.5 w-2.5 rounded-full ${i < done ? 'bg-(--color-icon-accent)' : 'ring-[1.5px] ring-(--color-border-control) ring-inset'}`} />
      ))}
    </span>
  );
}
