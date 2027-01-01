// A popup (Astryx Dialog + our theme): a card in the middle of the screen with a sky-blue title, like
// TitleCard on login. Closes on ✕, a tap outside, or Escape; focus goes back to what opened it.
// A long popup scrolls below its title, so ✕ always stays in reach: Astryx's Dialog itself cuts off
// whatever doesn't fit, so the scrolling box has to be ours.
// Questions like "Delete …?" use ConfirmPopup.jsx.
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { VStack } from '@astryxdesign/core/VStack';

export default function Popup({ open, title, subtitle, icon, onClose, children, testId, ...props }) {
  const onOpenChange = (isOpen) => !isOpen && onClose();
  return (
    <Dialog isOpen={open} onOpenChange={onOpenChange} width={448} maxHeight="85dvh" padding={0} data-testid={testId} {...props}>
      <div className="main-tile shrink-0 border-b border-(--color-text-primary)/15 py-4 pr-2 pl-4 wrap-break-word shadow-none!" data-popup-title>
        <DialogHeader title={title} subtitle={subtitle} startContent={icon} onOpenChange={onOpenChange} />
      </div>
      <div className="min-h-0 overflow-y-auto overscroll-contain p-4" data-popup-body>
        <VStack gap={4}>{children}</VStack>
      </div>
    </Dialog>
  );
}
