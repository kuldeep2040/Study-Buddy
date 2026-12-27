// Forgot password, step 2: the code from the email + a new password.
import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth.js';
import { getFormErrors } from '../../api/client.js';
import TextField from '../ui/TextField.jsx';
import Button from '../ui/Button.jsx';
import Alert from '../ui/Alert.jsx';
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
    <form onSubmit={handleSubmit} className="space-y-4" noValidate data-testid="reset-password">
      {/* Hidden username: lets password managers know which account this new password belongs to. */}
      <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
      <Alert tone="error">{error}</Alert>
      <TextField
        label="Code from the email"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="6 digits"
        value={form.code}
        // Digits only, so a pasted "123 456" works too.
        onChange={(event) => setField('code', event.target.value.replace(/\D/g, '').slice(0, 6))}
        error={fieldErrors.code}
        autoFocus
      />
      <TextField
        label="New password"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters."
        value={form.newPassword}
        onChange={(event) => setField('newPassword', event.target.value)}
        error={fieldErrors.newPassword}
        maxLength={72}
      />
      <TextField
        label="Confirm new password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        value={form.confirmPassword}
        onChange={(event) => setField('confirmPassword', event.target.value)}
        error={fieldErrors.confirmPassword}
        maxLength={72}
      />
      <p className="text-sm text-muted">You'll be logged in here and logged out on all your other devices.</p>
      <Button type="submit" size="lg" loading={saving} className="w-full">
        Save new password
      </Button>
      <ResendCode email={email} justSent={justSent} />
    </form>
  );
}
