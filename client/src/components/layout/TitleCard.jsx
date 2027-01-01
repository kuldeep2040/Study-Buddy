// One card whose top (the title) is sky blue, with the form below it on white.
// Used by login, signup, forgot password and every step of the first-time setup.
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';

export default function TitleCard({ title, subtitle, children }) {
  return (
    <Card padding={0} className="overflow-clip">
      <div
        className="main-tile grid gap-1 border-b border-(--color-text-primary)/15 px-5 py-5 shadow-none! sm:px-8"
        data-testid="title-tile"
      >
        <Heading level={1} className="text-xl! wrap-break-word">
          {title}
        </Heading>
        {subtitle && <p className="text-(--color-text-secondary)">{subtitle}</p>}
      </div>
      <div className="px-5 py-6 sm:px-8">{children}</div>
    </Card>
  );
}
