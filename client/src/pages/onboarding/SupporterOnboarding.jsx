// Supporter onboarding: 1) enter a code (or "no code yet")  2) linked 🎉 + connect Telegram (optional).
// Re-checks the server every 5s, so "Telegram connected" shows up by itself after pressing Start in Telegram.
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { VStack } from '@astryxdesign/core/VStack';
import { getSupporterDashboard } from '../../api/supporter.js';
import { completeOnboarding } from '../../api/settings.js';
import { getErrorMessage } from '../../api/client.js';
import { useAuth } from '../../hooks/useAuth.js';
import { usePolledData } from '../../hooks/usePolledData.js';
import FullPageStatus from '../../components/FullPageStatus.jsx';
import StepShell from '../../components/onboarding/StepShell.jsx';
import LinkStudentForm from '../../components/supporter/LinkStudentForm.jsx';
import TelegramConnect from '../../components/supporter/TelegramConnect.jsx';
import FormMessage from '../../components/ui/FormMessage.jsx';

export default function SupporterOnboarding() {
  const { updateUser } = useAuth();
  const { data, refresh } = usePolledData(getSupporterDashboard, { intervalMs: 5000 });
  const [linkedId, setLinkedId] = useState(null); // linkId right after entering a code
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState('');

  if (!data) return <FullPageStatus message="Getting things ready…" />;

  // Just linked, or linked earlier (e.g. they refreshed the page) → step 2.
  const student = data.students.find((s) => s.linkId === linkedId) ?? (linkedId ? null : data.students[0]);

  async function finish() {
    setFinishing(true);
    setError('');
    try {
      updateUser(await completeOnboarding('supporter')); // the route guard then opens the dashboard
    } catch (err) {
      setError(getErrorMessage(err));
      setFinishing(false);
    }
  }

  if (!student && !linkedId) {
    return (
      <StepShell step={1} totalSteps={2} title="Link with your student 🤝" subtitle="Enter the invite code they sent you.">
        <VStack gap={6}>
          <LinkStudentForm
            onLinked={(result) => {
              setLinkedId(result.linkId);
              refresh();
            }}
          />
          <section className="grid grid-cols-1 gap-1 border-t border-(--color-border) pt-6">
            <Heading level={2}>
              No code yet? ⏳
            </Heading>
            <p className="text-(--color-text-secondary)">
              Ask your student to open Study Buddy → <strong className="font-semibold text-(--color-text-primary)">Settings → Invite a supporter</strong>. They can send you the
              code on WhatsApp. It works once, for 24 hours.
            </p>
          </section>
          <VStack gap={3}>
            <FormMessage text={error} />
            <Button variant="ghost" width="100%" isLoading={finishing} onClick={finish} label="I'll do this later" />
          </VStack>
        </VStack>
      </StepShell>
    );
  }

  // Linked, but the dashboard hasn't reloaded yet: wait a moment.
  if (!student) return <FullPageStatus message="Linking…" />;

  return (
    <StepShell step={2} totalSteps={2} title={`You're following ${student.name} 🎉`}>
      <VStack gap={6}>
        <p>You can now see their study progress (read-only) on your dashboard.</p>
        <section className="grid grid-cols-1 gap-4 border-t border-(--color-border) pt-6">
          <div className="grid gap-1">
            <Heading level={2}>
              Get updates on Telegram 📱 (optional)
            </Heading>
            <p className="text-(--color-text-secondary)">
              You&apos;ll get a message when {student.name} starts and stops studying. Without it you still have your dashboard.
            </p>
          </div>
          <TelegramConnect linkId={student.linkId} connected={student.telegramConnected} onChange={refresh} variant="primary" />
        </section>
        <VStack gap={3}>
          <FormMessage text={error} />
          {/* Only one blue button at a time: connecting first, then "Finish". */}
          <Button
            variant={student.telegramConnected ? 'primary' : 'secondary'}
            size="lg"
            width="100%"
            isLoading={finishing}
            onClick={finish}
            label={student.telegramConnected ? 'Finish' : 'Skip for now'}
          />
        </VStack>
      </VStack>
    </StepShell>
  );
}
