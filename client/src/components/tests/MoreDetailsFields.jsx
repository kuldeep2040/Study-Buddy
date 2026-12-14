// The optional extras: mistake analysis (wrong / silly / not attempted) and rank / percentile.
import TextField from '../ui/TextField.jsx';

export default function MoreDetailsFields({ form, errors, onChange, disabled }) {
  const field = (key, label, props = {}) => (
    <TextField
      label={label}
      name={key}
      type="number"
      value={form[key]}
      error={errors[key]}
      disabled={disabled}
      onChange={(event) => onChange(key, event.target.value)}
      {...props}
    />
  );
  return (
    <div className="space-y-3" data-testid="more-details">
      <div>
        <p className="text-sm font-semibold text-ink">Mistake analysis</p>
        <p className="text-sm text-muted">Silly mistakes = you knew it but slipped. Count them inside your wrong answers.</p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {field('wrong', 'Wrong', { inputMode: 'numeric', min: 0, step: 1 })}
        {field('silly', 'Silly', { inputMode: 'numeric', min: 0, step: 1 })}
        {field('notAttempted', 'Skipped', { inputMode: 'numeric', min: 0, step: 1 })}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {field('percentile', 'Percentile', { inputMode: 'decimal', min: 0, max: 100, step: 'any', placeholder: 'e.g. 97.5' })}
        {field('rank', 'Rank', { inputMode: 'numeric', min: 1, step: 1, placeholder: 'e.g. 1520' })}
      </div>
    </div>
  );
}
