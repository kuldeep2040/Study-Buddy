// The round + in the bottom-right corner, just above the tab bar and lined up with the page column.
// Used by the Syllabus and Revise tabs; hide it while its popup is open. Give the page `pb-16`, so
// the last card can scroll up clear of it.
import { IconButton } from '@astryxdesign/core/IconButton';
import Icon from './Icon.jsx';

export default function FloatingAddButton({ label, onClick, testId }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 m-0">
      <div className="mx-auto flex max-w-xl justify-end px-4">
        <IconButton
          className="pointer-events-auto rounded-full!"
          variant="primary"
          size="lg"
          elevation="high"
          label={label}
          onClick={onClick}
          data-testid={testId}
          icon={<Icon name="plus" className="h-7 w-7" />}
        />
      </div>
    </div>
  );
}
