// Student onboarding step 3: invite a supporter (optional). Finishing marks onboarding complete;
// the route guard then sends him to the home screen automatically.
import { useEffect, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { VStack } from '@astryxdesign/core/VStack';
import { listMyLinks } from '../../api/links.js';
import { completeOnboarding } from '../../api/settings.js';
import { getErrorMessage } from '../../api/client.js';
import { useAuth } from '../../hooks/useAuth.js';
import StepShell from './StepShell.jsx';
import InviteCodeCard from '../settings/InviteCodeCard.jsx';
import FormMessage from '../ui/FormMessage.jsx';

export default function InviteStep({ examName, onBack }) {
  const { updateUser } = useAuth();
  const [pendingInvite, setPendingInvite] = useState(null);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState('');

  // If he already created a code earlier (e.g. before a refresh), show it again.
  useEffect(() => {
    const controller = new AbortController();
    listMyLinks({ signal: controller.signal })
      .then((data) => setPendingInvite(data.pendingInvite))
      .catch(() => {}); // not important: he can create a new one
    return () => controller.abort();
  }, []);

  async function finish() {
    setFinishing(true);
    setError('');
    try {
      updateUser(await completeOnboarding('student'));
    } catch (err) {
      setError(getErrorMessage(err));
      setFinishing(false);
    }
  }

  return (
    <StepShell
      step={3}
      title="Invite a supporter 🤝"
      subtitle="Someone who cheers you on, like a sibling or parent. Optional: you can study solo and invite someone later."
    >
      <VStack gap={4}>
        <InviteCodeCard pendingInvite={pendingInvite} onInviteChange={setPendingInvite} examName={examName} />
        <p className="text-sm text-(--color-text-secondary)">
          They sign up as a <strong className="font-semibold">supporter</strong> and enter your code. A friend who already studies here can use it too. Nothing is shared until they do.
        </p>
        <FormMessage text={error} />
        {/* White, not blue: the blue button on this step is the invite itself. */}
        <div className="flex gap-2">
          <Button size="lg" onClick={onBack} label="Back" />
          <Button size="lg" className="flex-1" isLoading={finishing} onClick={finish} label={pendingInvite ? 'Done' : 'Skip for now'} />
        </div>
      </VStack>
    </StepShell>
  );
}
