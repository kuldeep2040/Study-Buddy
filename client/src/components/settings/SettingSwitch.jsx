// One on/off setting that saves at once, on the account (all devices). `field` = the Settings field name.
import { useState } from 'react';
import { Switch } from '@astryxdesign/core/Switch';
import { updateSettings } from '../../api/settings.js';
import { getErrorMessage } from '../../api/client.js';

export default function SettingSwitch({ field, label, description, settings, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function change(next) {
    setSaving(true);
    setError('');
    try {
      onSaved(await updateSettings({ [field]: next }));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Switch
      label={label}
      description={description}
      value={settings[field]}
      onChange={change}
      isLoading={saving}
      labelPosition="start"
      labelSpacing="spread"
      width="100%"
      status={error ? { type: 'error', message: error } : undefined}
    />
  );
}
