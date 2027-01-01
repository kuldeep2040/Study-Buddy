// Forgot password, step 2: the code from the email + a new password.
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { useAuth } from '../../hooks/useAuth.js';
import { getFormErrors } from '../../api/client.js';
import FormMessage from '../ui/FormMessage.jsx';
import PasswordField from '../ui/PasswordField.jsx';
import ResendCode from './ResendCode.jsx';

// Friendly checks in the browser first; the server checks everything again.
function findProblem({ code, newPassword, confirmPassword }) {
  if (code.length !== 6) return { code: 'The code is the 6 digits from the email' };
  if (newPassword.length < 8) return { newPassword: 'Password must be at least 8 characters' };
  if (newPassword !== confirmPassword) return { confirmPassword: "The two passwords don't match. Please type them again." };
  return null;
}

export default function ResetPasswordForm({ email, justSent }) {
  const { resetPassword } = useAuth();
  const [form, setForm] = useState({ code: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    const problem = findProblem(form);
    if (problem) {
      setFieldErrors(problem);
      return;
    }
    setFieldErrors({});
    setSaving(true);
    try {
      // Success = logged in: PublicOnlyRoute moves us to the home screen by itself.
      await resetPassword({ email, code: form.code, newPassword: form.newPassword });
    } catch (err) {
      const { formError, fieldErrors: errorsByField } = getFormErrors(err);
      setError(formError || errorsByField.email || '');
      setFieldErrors(errorsByField);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate data-testid="reset-password">
      <VStack gap={4}>
        {/* Hidden username: lets password managers know which account this new password belongs to. */}
        <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
        <FormMessage text={error} />
        <TextInput
          label="Code from the email"
          htmlName="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="6 digits"
          value={form.code}
          // Digits only, so a pasted "123 456" works too.
          onChange={(value) => setField('code', value.replace(/\D/g, '').slice(0, 6))}
          status={fieldErrors.code ? { type: 'error', message: fieldErrors.code } : undefined}
          hasAutoFocus
        />
        <PasswordField
          label="New password"
          htmlName="newPassword"
          autoComplete="new-password"
          hint="At least 8 characters."
          value={form.newPassword}
          onChange={(value) => setField('newPassword', value)}
          error={fieldErrors.newPassword}
          maxLength={72}
        />
        <PasswordField
          label="Confirm new password"
          htmlName="confirmPassword"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={(value) => setField('confirmPassword', value)}
          error={fieldErrors.confirmPassword}
          maxLength={72}
        />
        <p className="text-sm text-(--color-text-secondary)">You'll be logged in here and logged out on all your other devices.</p>
        <VStack gap={2}>
          <Button type="submit" variant="primary" size="lg" width="100%" isLoading={saving} label="Save new password" />
          <ResendCode email={email} justSent={justSent} />
        </VStack>
      </VStack>
    </form>
  );
}
