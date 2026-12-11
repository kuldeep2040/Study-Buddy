// One-time link messages ("X is now your supporter", "X stopped following"), shown until dismissed.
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

const STYLE = {
  joined: { icon: '🎉', box: 'bg-success-soft text-success ring-success-line', button: 'hover:bg-success-soft' },
  other: { icon: 'ℹ️', box: 'bg-warn-soft text-warn-ink ring-warn-line', button: 'hover:bg-warn-soft' },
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
    <div className="space-y-2">
      {visible.map((notice) => {
        const style = STYLE[notice.kind] ?? STYLE.other;
        return (
          <div key={notice.linkId} role="status" className={`flex items-start gap-3 rounded-xl px-4 py-3 text-sm ring-1 ${style.box}`}>
            <span aria-hidden="true">{style.icon}</span>
            <p className="flex-1">{TEXT[role][notice.kind]?.(notice.name) ?? `${notice.name} ended the link.`}</p>
            <button type="button" onClick={() => dismiss(notice)} className={`-my-2 min-h-11 shrink-0 rounded-lg px-2 font-medium ${style.button}`}>
              OK
            </button>
          </div>
        );
      })}
    </div>
  );
}
