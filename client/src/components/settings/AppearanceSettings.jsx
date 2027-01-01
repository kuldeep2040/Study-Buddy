// Light / Dark / Auto (Settings). The moon/sun button in the top bar changes the same setting.
// Saved on this device only (each phone or laptop can choose its own).
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { VStack } from '@astryxdesign/core/VStack';
import { useTheme } from '../../hooks/useTheme.js';

const OPTIONS = [
  { value: 'auto', label: 'Auto' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function AppearanceSettings() {
  const { preference, setPreference } = useTheme();
  return (
    <VStack gap={3}>
      <p className="text-sm text-(--color-text-secondary)">Auto follows your phone or laptop setting.</p>
      <SegmentedControl label="Theme" layout="fill" value={preference} onChange={setPreference}>
        {OPTIONS.map((option) => (
          <SegmentedControlItem key={option.value} value={option.value} label={option.label} />
        ))}
      </SegmentedControl>
    </VStack>
  );
}
