// A boost that just arrived pops up at the top of the screen for a few seconds — above
// everything, including the full-screen timer and an open popup, so it's seen mid-session too.
// (popover="manual" puts it in the browser's "top layer", where popups live as well.)
import { useEffect, useRef } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
import { IconButton } from '@astryxdesign/core/IconButton';
import { StackItem } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import Icon from '../ui/Icon.jsx';

const SHOW_FOR_MS = 8000;

// The heart here = a quick "Thanks" reply; a tap on the words opens all boosts (it covers the bell meanwhile).
export default function BoostToast({ boost, onClose, onReply, onOpen }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!boost) return undefined;
    ref.current?.showPopover?.();
    const id = setTimeout(onClose, SHOW_FOR_MS);
    return () => clearTimeout(id);
  }, [boost, onClose]);

  if (!boost) return null;

  return (
    <div
      ref={ref}
      popover="manual"
      className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] bottom-auto z-[60] m-0 flex w-full max-w-none justify-center overflow-visible border-0 bg-transparent px-4 pb-8"
    >
      <Card role="status" data-testid="boost-toast" elevation="high" padding={3} className="pointer-events-auto" width="100%" maxWidth={448}>
        <HStack gap={2} vAlign="center">
          <StackItem size="fill">
            <button type="button" onClick={onOpen} className="flex min-h-11 w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg text-left">
              <Icon name="bolt" className="h-6 w-6 shrink-0 text-(--color-text-warning)" />
              <span className="min-w-0 flex-1">
                <Text type="supporting" color="secondary" display="block">
                  Boost from {boost.supporterName}
                </Text>
                <Text weight="semibold" maxLines={1} display="block">
                  {boost.text}
                </Text>
              </span>
            </button>
          </StackItem>
          <IconButton variant="ghost" onClick={() => onReply(boost, { reply: 'thanks' })} label="Reply thanks" icon={<Icon name="heart" className="h-5 w-5" />} />
          <IconButton variant="ghost" onClick={onClose} label="Close" icon={<Icon name="close" className="h-5 w-5" />} />
        </HStack>
      </Card>
    </div>
  );
}
