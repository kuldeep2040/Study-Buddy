// The search box above the syllabus: filters chapters / questions as you type, ✕ clears it.
import Icon from '../ui/Icon.jsx';

export default function SyllabusSearch({ value, onChange, placeholder }) {
  return (
    <div className="relative">
      <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-faint" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => event.key === 'Escape' && onChange('')}
        placeholder={placeholder}
        aria-label={placeholder}
        enterKeyHint="search"
        autoComplete="off"
        data-testid="syllabus-search"
        // text-base (16 px) so iPhones don't zoom in when the box is tapped
        className="block min-h-12 w-full rounded-2xl border border-line bg-surface pr-12 pl-11 text-base text-ink shadow-sm placeholder:text-faint focus:border-accent focus:ring-2 focus:ring-brand-line focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute top-1/2 right-0.5 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:text-ink"
        >
          <Icon name="close" className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}
