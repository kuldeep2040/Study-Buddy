// The optional extras: mistake analysis (wrong / silly / not attempted) and rank / percentile.
import { VStack } from '@astryxdesign/core/VStack';
import NumberBox from './NumberBox.jsx';

export default function MoreDetailsFields({ form, errors, onChange, disabled }) {
  const field = (key, label, props) => (
    <NumberBox label={label} htmlName={key} value={form[key]} error={errors[key]} isDisabled={disabled} onChange={(value) => onChange(key, value)} {...props} />
  );
  return (
    <VStack gap={3} data-testid="more-details">
      <div>
        <p className="font-semibold">Mistake analysis</p>
        <p className="text-sm text-(--color-text-secondary)">Silly mistakes = you knew it but slipped. Count them inside your wrong answers.</p>
      </div>
      <div className="grid grid-cols-3 items-start gap-2">
        {field('wrong', 'Wrong', { inputMode: 'numeric', min: 0, step: 1 })}
        {field('silly', 'Silly', { inputMode: 'numeric', min: 0, step: 1 })}
        {field('notAttempted', 'Skipped', { inputMode: 'numeric', min: 0, step: 1 })}
      </div>
      <div className="grid grid-cols-2 items-start gap-2">
        {field('percentile', 'Percentile', { inputMode: 'decimal', min: 0, max: 100, placeholder: 'e.g. 97.5' })}
        {field('rank', 'Rank', { inputMode: 'numeric', min: 1, step: 1, placeholder: 'e.g. 1520' })}
      </div>
    </VStack>
  );
}
