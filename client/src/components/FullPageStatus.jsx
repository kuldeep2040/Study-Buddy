// Full-screen loading state. If loading takes more than a few seconds, we explain why:
// Render's free server "sleeps" when idle and needs up to ~50s to wake up.
import { useEffect, useState } from 'react';
import Spinner from './ui/Spinner.jsx';

const SLOW_AFTER_MS = 3000;

export default function FullPageStatus({ message = 'Loading…' }) {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer); // cleanup if the page finishes loading first
  }, []);

  return (
    <div className="paper flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <Spinner className="h-8 w-8 text-(--color-icon-accent)" />
      <p className="text-lg font-semibold">{isSlow ? 'Waking up the server… ☕' : message}</p>
      {isSlow && (
        <p className="max-w-xs text-(--color-text-secondary)">
          The first visit after a break can take up to a minute. Thanks for your patience!
        </p>
      )}
    </div>
  );
}
