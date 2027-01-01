// The search box above the syllabus: filters chapters / questions as you type, ✕ or Escape clears it.
import { TextInput } from '@astryxdesign/core/TextInput';
import Icon from '../ui/Icon.jsx';

export default function SyllabusSearch({ value, onChange, placeholder }) {
  return (
    <TextInput
      type="search"
      label={placeholder}
      isLabelHidden
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      onKeyDown={(event) => event.key === 'Escape' && onChange('')}
      startIcon={<Icon name="search" className="h-5 w-5" />}
      hasClear
      enterKeyHint="search"
      autoComplete="off"
      data-testid="syllabus-search"
    />
  );
}
