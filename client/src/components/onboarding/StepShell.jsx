// The frame around every onboarding step: logo, "Step 2 of 3" + progress bar, then the card.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@astryxdesign/core/Button';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { useAuth } from '../../hooks/useAuth.js';
import { startPathFor } from '../../utils/roles.js';
import Logo from '../layout/Logo.jsx';
import TitleCard from '../layout/TitleCard.jsx';

export default function StepShell({ step, totalSteps = 3, title, subtitle, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const progress = `Step ${step} of ${totalSteps}`;

  async function handleLogout() {
    setLoggingOut(true); // it can take a few seconds (this device's notifications are switched off first)
    await logout();
  }

  return (
    <div className="paper min-h-dvh">
      <main className="mx-auto grid max-w-md grid-cols-1 gap-5 px-4 py-6">
        <header className="-ml-0.5 flex items-center gap-2">
          <Logo className="h-9 w-auto max-w-none" />
          {user?.onboardingCompleted ? ( // adding a second profile: they can go back to the first one
            <Button variant="ghost" size="sm" className="-mr-3 ml-auto" onClick={() => navigate(startPathFor(user))} label="Not now" />
          ) : (
            <Button variant="ghost" size="sm" className="-mr-3 ml-auto" isLoading={loggingOut} onClick={handleLogout} label="Log out" />
          )}
        </header>

        <div className="grid gap-2">
          <p className="font-semibold text-(--color-text-accent)">{progress}</p>
          <div aria-hidden="true">
            <ProgressBar label={progress} isLabelHidden value={step} max={totalSteps} />
          </div>
        </div>

        <TitleCard title={title} subtitle={subtitle}>
          {children}
        </TitleCard>
      </main>
    </div>
  );
}
