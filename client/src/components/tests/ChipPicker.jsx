// A row of pill buttons where exactly one is picked (like radio buttons): the exam in the form,
// the exam filter on the Tests tab. Scrolls sideways on small phones.
export default function ChipPicker({ label, options, value, onChange, disabled = false }) {
  return (
    <div role="radiogroup" aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={`min-h-10 shrink-0 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition disabled:opacity-60 ${
              selected ? 'bg-brand text-white shadow-sm' : 'bg-surface text-ink ring-1 ring-line hover:bg-surface-2'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
