// One-time link messages ("X is now your supporter", "X stopped following"), shown until dismissed.
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { VStack } from '@astryxdesign/core/VStack';
import { dismissNotice } from '../../api/links.js';

const TEXT = {
  student: {
    joined: (name) => `${name} is now your supporter. They can see your study progress (see "What your supporters can see" in Settings).`,
    ended: (name) => `${name} stopped following your progress. They can't see anything anymore.`,
    cancelled: (name) => `${name} cancelled their request to be your supporter.`, // legacy
  },
  supporter: {
    // Legacy: students can no longer decline or remove, but old messages may still exist.
    declined: (name) => `${name} declined your request.`,
    ended: (name) => `${name} removed you as a supporter. You can't see their progress anymore.`,
  },
};

// Notices dismissed during this visit. A list reload that was already on its way when "OK" was
// tapped still contains the notice (the server hadn't saved the dismissal yet), so we keep hiding
// it here instead of letting it flash back. Keyed by link AND kind: "joined" then "ended" are two messages.
const dismissedHere = new Set();
const noticeKey = (notice) => `${notice.linkId}:${notice.kind}`;

export default function LinkNotices({ notices, role, onDismissed }) {
  const visible = (notices ?? []).filter((notice) => !dismissedHere.has(noticeKey(notice)));
  if (!visible.length) return null;

  async function dismiss(notice) {
    dismissedHere.add(noticeKey(notice));
    onDismissed(notice.linkId); // hide it right away; the server call can finish in the background
    dismissNotice(notice.linkId).catch(() => {});
  }

  return (
    <VStack gap={2}>
      {visible.map((notice) => (
        <Banner
          key={notice.linkId}
          role="status"
          status={notice.kind === 'joined' ? 'success' : 'warning'}
          title={TEXT[role][notice.kind]?.(notice.name) ?? `${notice.name} ended the link.`}
          endContent={<Button variant="ghost" onClick={() => dismiss(notice)} label="OK" />}
        />
      ))}
    </VStack>
  );
}
