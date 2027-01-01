// Supporter view "Telegram updates": connect/disconnect works today; the in-app feed of the
// messages (shown in the design) isn't built yet, so it's marked "coming soon".
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { VStack } from '@astryxdesign/core/VStack';
import Icon from '../ui/Icon.jsx';
import TelegramConnect from './TelegramConnect.jsx';

export default function TelegramUpdatesCard({ linkId, connected, onChange }) {
  return (
    <Card data-testid="telegram-updates">
      <VStack gap={3}>
        <Heading level={2} className="flex items-center gap-2">
          <Icon name="send" className="h-5 w-5 shrink-0 text-(--color-icon-accent)" /> Telegram updates
        </Heading>
        <TelegramConnect linkId={linkId} connected={connected} onChange={onChange} />
        <div className="border-t border-(--color-border) pt-3">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-semibold">Message history</h3>
            <span className="text-sm text-(--color-text-secondary)">Coming soon</span>
          </div>
          <p className="text-sm text-(--color-text-secondary)">The start and stop messages you receive will also be listed here.</p>
        </div>
      </VStack>
    </Card>
  );
}
