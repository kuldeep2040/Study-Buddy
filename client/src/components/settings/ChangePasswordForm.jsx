// Settings → Account → Change password (students and supporters).
// Current password + new password twice. On success the server logs out every OTHER device and
// gives this one a fresh login, so the user stays right here.
import { useState } from 'react';
import { changePassword } from '../../api/auth.js';
import { getFormErrors } from '../../api/client.js';
import { getDeviceSubscription } from '../../utils/push.js';
import TextField from '../ui/TextField.jsx';
import Button from '../ui/Button.jsx';
import Alert from '../ui/Alert.jsx';

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' };

// This device's push address (if notifications are on here), so the server keeps it.
async function thisDevicePushEndpoint() {
  try {
    return (await getDeviceSubscription())?.endpoint || undefined;
  } catch {
    return undefined;
  }
}

export default function ChangePasswordForm({ email }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [done, setDone] = useState(false);

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
    setDone(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    // Friendly checks in the browser first; the server checks everything again.
    if (!form.currentPassword) {
      setFieldErrors({ currentPassword: 'Please enter your current password' });
      return;
    }
    if (form.newPassword.length < 8) {
      setFieldErrors({ newPassword: 'Password must be at least 8 characters' });
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setFieldErrors({ confirmPassword: "The two new passwords don't match. Please type them again." });
      return;
    }

    setSaving(true);
    setError('');
    setFieldErrors({});
    try {
      await changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
        keepPushEndpoint: await thisDevicePushEndpoint(),
      });
      setForm(EMPTY);
      setDone(true);
    } catch (err) {
      const { formError, fieldErrors: errorsByField } = getFormErrors(err);
      setError(formError);
      setFieldErrors(errorsByField);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate data-testid="change-password">
      <p className="text-sm text-muted">
        Changing your password logs you out on all your other phones and computers. You stay logged in here.
      </p>
      {/* Hidden username: lets password managers know which account this new password belongs to. */}
      <input type="email" name="username" autoComplete="username" value={email || ''} readOnly hidden />
      <Alert tone="success">{done && "✅ Password changed. You've been logged out on your other devices."}</Alert>
      <Alert tone="error">{error}</Alert>
      <TextField
        label="Current password"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        value={form.currentPassword}
        onChange={(e) => setField('currentPassword', e.target.value)}
        error={fieldErrors.currentPassword}
        maxLength={200}
      />
      <TextField
        label="New password"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters."
        value={form.newPassword}
        onChange={(e) => setField('newPassword', e.target.value)}
        error={fieldErrors.newPassword}
        maxLength={72}
      />
      <TextField
        label="Confirm new password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        value={form.confirmPassword}
        onChange={(e) => setField('confirmPassword', e.target.value)}
        error={fieldErrors.confirmPassword}
        maxLength={72}
      />
      <Button type="submit" loading={saving} className="w-full">
        Change password
      </Button>
    </form>
  );
}
