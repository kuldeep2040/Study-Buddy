// An on/off switch. role="switch" + aria-checked: screen readers announce it as on/off.
// `labelledBy` = the id of the text that names it.
export default function Switch({ on, onChange, labelledBy, disabled = false, className = '' }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-labelledby={labelledBy}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`relative h-8 w-14 shrink-0 rounded-full transition disabled:opacity-60 ${on ? 'bg-brand' : 'bg-line'} ${className}`}
    >
      <span className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-surface shadow transition ${on ? 'translate-x-6' : ''}`} />
    </button>
  );
}
