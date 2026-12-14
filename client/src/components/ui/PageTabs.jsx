// A row of tabs that splits a long page into smaller parts (supporter's student page).
// Sticks under the top bar while scrolling, and scrolls sideways if the labels don't fit.
export default function PageTabs({ label, tabs, value, onChange, idPrefix }) {
  return (
    <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 -mx-4 border-b border-line bg-page/95 px-4 backdrop-blur">
      <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
        {tabs.map((tab) => {
          const selected = tab.value === value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              id={`${idPrefix}-tab-${tab.value}`}
              aria-selected={selected}
              aria-controls={`${idPrefix}-panel`}
              onClick={() => onChange(tab.value)}
              className={`min-h-11 flex-1 shrink-0 border-b-2 px-1.5 text-sm font-semibold whitespace-nowrap transition ${
                selected ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
