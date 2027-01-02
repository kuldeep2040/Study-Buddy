// The short message at the bottom after switching profiles ("Switched to Supporter"), or after adding
// the second one (with the double-tap tip). Comes along with the navigation: navigate(path, { state: { profileNote, tip } }).
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

export const SWITCH_TIP = 'Tip: double tap your profile icon to switch.';

export default function ProfileNote() {
  const { state, key } = useLocation();
  const [hiddenKey, setHiddenKey] = useState(null);
  const text = state?.profileNote;
  const tip = state?.tip;

  useEffect(() => {
    if (!text) return undefined;
    // Forget it in the browser's history, or a page refresh would show it again.
    window.history.replaceState({ ...window.history.state, usr: null }, '');
    const timer = setTimeout(() => setHiddenKey(key), tip ? 8000 : 2200);
    return () => clearTimeout(timer);
  }, [text, tip, key]);

  // The box is always there (empty), so screen readers notice when the text appears.
  return (
    <div role="status" data-testid="profile-note" className="pointer-events-none fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 flex justify-center px-4">
      {text && hiddenKey !== key && (
        <p className="max-w-sm rounded-(--radius-container) bg-(--color-text-primary) px-4 py-2.5 text-center text-sm font-semibold text-(--color-background-surface) shadow-lg">
          {text}
          {tip && <span className="block font-normal">{tip}</span>}
        </p>
      )}
    </div>
  );
}
