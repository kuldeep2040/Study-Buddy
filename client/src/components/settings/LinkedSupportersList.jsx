// The main tile of Settings: everyone who can see the student's progress, and
// whether they get Telegram messages. Always visible (transparency).
// No Remove button: the owner decided only the supporter can end a link ("Stop following").
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { VStack } from '@astryxdesign/core/VStack';
import Icon from '../ui/Icon.jsx';

const dateFormatter = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' });

export default function LinkedSupportersList({ supporters }) {
  return (
    <Card className="main-tile" data-testid="linked-supporters">
      <VStack gap={2}>
        <Heading level={2}>Your supporters</Heading>
        {supporters.length === 0 ? (
          <div className="flex gap-2">
            <Icon name="lock" className="mt-0.5 h-5 w-5 shrink-0" />
            <p>
              No one is linked, so <strong className="font-semibold">nothing is shared</strong>. Create an invite code below if you&apos;d like
              someone to cheer you on.
            </p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-(--color-text-primary)/15 border-y border-(--color-text-primary)/15">
              {supporters.map((supporter) => (
                <li key={supporter.linkId} className="grid gap-0.5 py-3">
                  <p className="font-semibold wrap-break-word">{supporter.supporterName}</p>
                  <p className="text-sm wrap-anywhere text-(--color-text-secondary)">
                    {supporter.supporterEmail} · since {dateFormatter.format(new Date(supporter.linkedAt))}
                  </p>
                  <p className="flex items-center gap-1.5 text-sm text-(--color-text-secondary)">
                    {supporter.telegramConnected && <Icon name="send" className="h-4 w-4 shrink-0" />}
                    {supporter.telegramConnected ? 'Gets Telegram updates' : 'No Telegram (dashboard only)'}
                  </p>
                </li>
              ))}
            </ul>
            <p className="text-sm text-(--color-text-secondary)">Supporters stay linked until they choose to stop following.</p>
          </>
        )}
      </VStack>
    </Card>
  );
}
