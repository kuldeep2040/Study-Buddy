// Create / show / copy / share / cancel the one-time invite code a supporter enters.
// Used in student onboarding (step 3) and in Settings.
import { useEffect, useRef, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { VStack } from '@astryxdesign/core/VStack';
import { createInvite, endLink } from '../../api/links.js';
import { getErrorMessage } from '../../api/client.js';
import { prettyCode, whatsappInviteUrl } from '../../utils/share.js';
import FormMessage from '../ui/FormMessage.jsx';
import Icon from '../ui/Icon.jsx';

/** "23 hours" / "1 hour" (never "1 hours"). */
function hoursLeft(expiresAt) {
  const hours = Math.max(1, Math.ceil((Date.parse(expiresAt) - Date.now()) / 3600000));
  return hours === 1 ? '1 hour' : `${hours} hours`;
}

// `autoCreate`: make a code right away if there isn't one (used by the profile menu's "Invite a supporter").
export default function InviteCodeCard({ pendingInvite, onInviteChange, examName, autoCreate = false }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  async function run(action) {
    setBusy(true);
    setError('');
    setCopied(false);
    try {
      await action();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const handleCreate = () => run(async () => onInviteChange(await createInvite()));

  // Only once per visit (a ref survives re-renders, and React's dev double-run of effects).
  const autoCreated = useRef(false);
  useEffect(() => {
    if (!autoCreate || pendingInvite || autoCreated.current) return;
    autoCreated.current = true;
    handleCreate();
  }); // eslint-disable-line react-hooks/exhaustive-deps
  const handleCancel = () =>
    run(async () => {
      await endLink(pendingInvite.linkId);
      onInviteChange(null);
    });

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(prettyCode(pendingInvite.code));
      setCopied(true);
    } catch {
      setError("Couldn't copy automatically. Please select the code and copy it.");
    }
  }

  return (
    <VStack gap={4}>
      <FormMessage text={error} />
      {/* Linking is permanent from the student's side, so say so BEFORE the code is shared. */}
      <Banner
        status="warning"
        title={
          <>
            Whoever enters this code becomes your supporter <strong className="font-semibold">right away</strong>, and only they can end the link.
            Share it only with someone you trust.
          </>
        }
      />

      {pendingInvite ? (
        <VStack gap={3}>
          <div className="text-center">
            <p className="text-sm text-(--color-text-secondary)">Your invite code</p>
            <p className="font-(family-name:--font-family-heading) text-3xl font-bold tracking-wider tabular-nums select-all" data-testid="invite-code">
              {prettyCode(pendingInvite.code)}
            </p>
            <p className="text-sm text-(--color-text-secondary)">Works once · expires in {hoursLeft(pendingInvite.expiresAt)}</p>
          </div>
          <Button
            variant="primary"
            width="100%"
            href={whatsappInviteUrl({ code: pendingInvite.code, examName })}
            target="_blank"
            rel="noopener noreferrer"
            label="Share on WhatsApp"
          />
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={handleCopy} icon={copied ? <Icon name="check" className="h-5 w-5" /> : undefined} label={copied ? 'Copied' : 'Copy code'} />
            <Button onClick={handleCreate} isLoading={busy} label="New code" />
            <Button variant="ghost" onClick={handleCancel} isDisabled={busy} label="Cancel" />
          </div>
        </VStack>
      ) : (
        <Button variant="primary" width="100%" onClick={handleCreate} isLoading={busy} label="Create invite code" />
      )}
    </VStack>
  );
}
