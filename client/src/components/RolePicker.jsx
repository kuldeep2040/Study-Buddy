// "I'm a student" / "I'm a supporter": two cards to choose from. They work like radio buttons
// (arrow keys too). `value` is '' until one is chosen.
import { FieldStatus } from '@astryxdesign/core/FieldStatus';
import { SelectableCard } from '@astryxdesign/core/SelectableCard';
import { SelectableCardGroup } from '@astryxdesign/core/SelectableCardGroup';
import Icon from './ui/Icon.jsx';

const ROLE_OPTIONS = [
  {
    value: 'student',
    icon: 'cap',
    title: "I'm a student",
    description: 'Track your study time, stay focused and see your progress.',
  },
  {
    value: 'supporter',
    icon: 'heart',
    title: "I'm a supporter",
    description: 'Encourage a student. You get read-only updates they choose to share.',
  },
];

export default function RolePicker({ value, onChange, error }) {
  return (
    <div className="grid gap-2">
      <SelectableCardGroup label="Who are you?" htmlName="role" orientation="vertical" value={value || null} onChange={onChange}>
        {ROLE_OPTIONS.map((option) => (
          <SelectableCard
            key={option.value}
            value={option.value}
            label={option.title}
            width="100%"
            renderIndicator={() => null} // no extra circle: the blue ring shows the choice
          >
            <div className="flex gap-3">
              <Icon name={option.icon} className="h-6 w-6 shrink-0 text-(--color-icon-accent)" />
              <div className="min-w-0">
                <p className="font-semibold">{option.title}</p>
                <p className="text-sm text-(--color-text-secondary)">{option.description}</p>
              </div>
            </div>
          </SelectableCard>
        ))}
      </SelectableCardGroup>
      <p className="text-sm text-(--color-text-secondary)">Both? Pick one now, you can add the other later in the profile menu.</p>
      {error && <FieldStatus type="error" message={error} variant="detached" />}
    </div>
  );
}
