// "RS  Riya's progress / You're their supporter": who this page is about.
import { Avatar } from '@astryxdesign/core/Avatar';
import { Heading } from '@astryxdesign/core/Heading';

export default function StudentHeader({ name }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar name={name} size={48} tooltip={false} aria-hidden="true" />
      <div className="min-w-0">
        <Heading level={1} className="text-xl! wrap-break-word">
          {name}&apos;s progress
        </Heading>
        <p className="text-sm text-(--color-text-secondary)">You&apos;re their supporter · read-only</p>
      </div>
    </div>
  );
}
