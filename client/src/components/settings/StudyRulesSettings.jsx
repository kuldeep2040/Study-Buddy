// Settings → "Study rules" section: "Require a supporter before studying" switch (off by default). Saves immediately.
import SettingSwitch from './SettingSwitch.jsx';

export default function StudyRulesSettings({ settings, onSaved }) {
  return (
    <SettingSwitch
      field="requireSupporterBeforeStudy"
      label="Require a supporter before studying"
      description="When on, the Start button is hidden until at least one supporter is linked. Off by default: you can always study solo."
      settings={settings}
      onSaved={onSaved}
    />
  );
}
