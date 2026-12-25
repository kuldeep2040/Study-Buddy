// The round + in the bottom-right corner, just above the tab bar and lined up with the page column.
// Used by the Syllabus and Revise tabs; hide it while its popup is open. Give the page `pb-16`, so
// the last card can scroll up clear of it.
import Icon from './Icon.jsx';

export default function FloatingAddButton({ label, onClick, testId }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 m-0">
      <div className="mx-auto flex max-w-xl justify-end px-4">
        <button
          type="button"
          onClick={onClick}
          aria-label={label}
          data-testid={testId}
          className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-lg shadow-black/20 transition hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <Icon name="plus" className="h-7 w-7" />
        </button>
      </div>
    </div>
  );
}
