// Settings → Account → Change password (students and supporters).
// Current password + new password twice. On success the server logs out every OTHER device and
// gives this one a fresh login, so the user stays right here.
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { VStack } from '@astryxdesign/core/VStack';
import { changePassword } from '../../api/auth.js';
import { getFormErrors } from '../../api/client.js';
import { getDeviceSubscription } from '../../utils/push.js';
import FormMessage from '../ui/FormMessage.jsx';
import PasswordField from '../ui/PasswordField.jsx';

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

  const field = (name, label, props) => (
    <PasswordField label={label} htmlName={name} value={form[name]} onChange={(value) => setField(name, value)} error={fieldErrors[name]} {...props} />
  );

  return (
    <form onSubmit={handleSubmit} noValidate data-testid="change-password">
      <VStack gap={4}>
        <p className="text-sm text-(--color-text-secondary)">
          Changing your password logs you out on all your other phones and computers. You stay logged in here.
        </p>
        {/* Hidden username: lets password managers know which account this new password belongs to. */}
        <input type="email" name="username" autoComplete="username" value={email || ''} readOnly hidden />
        <FormMessage tone="success" text={done && "Password changed. You've been logged out on your other devices."} />
        <FormMessage text={error} />
        {field('currentPassword', 'Current password', { autoComplete: 'current-password', maxLength: 200 })}
        {field('newPassword', 'New password', { autoComplete: 'new-password', hint: 'At least 8 characters.', maxLength: 72 })}
        {field('confirmPassword', 'Confirm new password', { autoComplete: 'new-password', maxLength: 72 })}
        <Button type="submit" variant="primary" width="100%" isLoading={saving} label="Change password" />
      </VStack>
    </form>
  );
}
