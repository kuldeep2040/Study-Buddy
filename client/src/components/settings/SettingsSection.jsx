// One row of a settings card: icon, title and a short summary ("JEE Main · 4h a day"), so the value shows
// without opening it. Tap to open. The content stays (hidden) while closed, so a half-typed form isn't lost.
import { useId, useState } from 'react';
import { Card } from '@astryxdesign/core/Card';
import Icon from '../ui/Icon.jsx';

/** A card of rows that belong together, with a line between them. */
export function SettingsGroup({ children }) {
  return (
    <Card padding={0} className="divide-y divide-(--color-border) overflow-clip">
      {children}
    </Card>
  );
}

export default function SettingsSection({ icon, title, summary, defaultOpen = false, children, ...props }) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();
  return (
    <section {...props}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-16 w-full cursor-pointer items-center gap-3 px-4 py-3 text-left hover:bg-(--color-background-muted)/50 focus-visible:rounded-(--radius-container) focus-visible:-outline-offset-2"
      >
        <Icon name={icon} className="h-6 w-6 shrink-0 text-(--color-icon-secondary)" />
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="font-semibold">{title}</span>
          {summary && <span className="line-clamp-2 text-sm wrap-break-word text-(--color-text-secondary)">{summary}</span>}
        </span>
        <Icon name="chevron" className={`h-5 w-5 shrink-0 text-(--color-icon-secondary) ${open ? '-rotate-90' : 'rotate-90'}`} />
      </button>
      <div id={contentId} hidden={!open} className="px-4 pt-1 pb-5">
        {children}
      </div>
    </section>
  );
}
