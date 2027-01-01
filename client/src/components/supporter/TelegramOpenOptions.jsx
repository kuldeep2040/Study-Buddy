// Three ways to send "/start <code>" to our bot, from most to least convenient:
//   1. tg://resolve…  → opens the Telegram APP directly (no website involved, so it can't be
//                        blocked by internet providers that block t.me — e.g. some Indian ISPs)
//   2. https://t.me/… → the normal web link (works where t.me isn't blocked)
//   3. manual          → search the bot in Telegram and send the command yourself (always works)
import { useId, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Link } from '@astryxdesign/core/Link';
import { VStack } from '@astryxdesign/core/VStack';
import Icon from '../ui/Icon.jsx';

export default function TelegramOpenOptions({ deepLink }) {
  const [copied, setCopied] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const helpId = useId();

  // deepLink looks like https://t.me/<botUsername>?start=<code>
  const url = new URL(deepLink);
  const botUsername = url.pathname.slice(1);
  const code = url.searchParams.get('start');
  const appLink = `tg://resolve?domain=${botUsername}&start=${code}`;
  const command = `/start ${code}`;

  async function copyCommand() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
    } catch {
      setCopied(false); // the command is selectable, so they can copy it by hand
    }
  }

  return (
    <VStack gap={3}>
      <Button variant="primary" width="100%" href={appLink} icon={<Icon name="send" className="h-5 w-5" />} label="Open Telegram" />
      <p className="text-sm text-(--color-text-secondary)">
        In Telegram, just press the <strong className="font-semibold">START</strong> button.{' '}
        <strong className="font-semibold">You don&apos;t need to type anything.</strong> The bot replies &ldquo;✅ Connected!&rdquo; and this page
        updates by itself. Works once, for 1 hour.
      </p>

      <div>
        <button
          type="button"
          aria-expanded={helpOpen}
          aria-controls={helpId}
          onClick={() => setHelpOpen((open) => !open)}
          className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] cursor-pointer items-center justify-between gap-3 rounded-(--radius-element) px-2 text-left font-semibold hover:bg-(--color-background-muted)/50 focus-visible:-outline-offset-2"
        >
          Telegram didn&apos;t open?
          <Icon name="chevron" className={`h-5 w-5 shrink-0 text-(--color-icon-secondary) ${helpOpen ? '-rotate-90' : 'rotate-90'}`} />
        </button>
        <div id={helpId} hidden={!helpOpen} className="pt-1 text-sm">
          <VStack gap={3}>
            <p>
              Try the{' '}
              <Link href={deepLink} target="_blank" rel="noopener noreferrer" type="inherit" weight="semibold" hasUnderline>
                web link
              </Link>{' '}
              (some internet providers block it), or do it by hand:
            </p>
            <ol className="grid list-decimal gap-1 pl-5">
              <li>
                In Telegram, search for <strong className="font-semibold">@{botUsername}</strong> and open it.
              </li>
              <li>Send this exact message:</li>
            </ol>
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 rounded-(--radius-inner) bg-(--color-background-muted) px-3 py-2.5 font-mono text-sm wrap-anywhere select-all" data-testid="telegram-command">
                {command}
              </code>
              <Button onClick={copyCommand} icon={copied ? <Icon name="check" className="h-5 w-5" /> : undefined} label={copied ? 'Copied' : 'Copy'} />
            </div>
          </VStack>
        </div>
      </div>
    </VStack>
  );
}
