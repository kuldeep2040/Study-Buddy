// A supporter's Telegram connection for ONE link.
// Two taps: "Connect Telegram" (we create a one-time code) → "Open Telegram" (a real link, so
// phones open the Telegram app; browsers block windows opened after a network request).
// See TelegramOpenOptions for the tg:// link + fallbacks (some ISPs block t.me).
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { VStack } from '@astryxdesign/core/VStack';
import { connectTelegram, disconnectTelegram } from '../../api/supporter.js';
import { getErrorMessage } from '../../api/client.js';
import Icon from '../ui/Icon.jsx';
import FormMessage from '../ui/FormMessage.jsx';
import TelegramOpenOptions from './TelegramOpenOptions.jsx';

export default function TelegramConnect({ linkId, connected, onChange, variant }) {
  const [deepLink, setDeepLink] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(action) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (connected) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 font-semibold text-(--color-text-success)">
          <Icon name="check" className="h-5 w-5" /> Telegram connected
        </p>
        <Button
          variant="ghost"
          isLoading={busy}
          onClick={() =>
            run(async () => {
              await disconnectTelegram(linkId);
              setDeepLink(null);
              onChange?.();
            })
          }
          label="Disconnect"
        />
        {error && (
          <div className="w-full">
            <FormMessage text={error} />
          </div>
        )}
      </div>
    );
  }

  return (
    <VStack gap={3}>
      {deepLink ? (
        <>
          <TelegramOpenOptions deepLink={deepLink} />
          {import.meta.env.DEV && (
            <p className="text-sm text-(--color-text-warning)">
              Dev note: Telegram can only reach Study Buddy once it&apos;s deployed online, so this won&apos;t connect on
              localhost.
            </p>
          )}
        </>
      ) : (
        <Button
          variant={variant} // blue in the first-time setup; white on the student page, where the boost button is the blue one
          width="100%"
          isLoading={busy}
          onClick={() => run(async () => setDeepLink((await connectTelegram(linkId)).deepLink))}
          label="Connect Telegram"
        />
      )}
      <FormMessage text={error} />
    </VStack>
  );
}
