import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { useAuth } from '../hooks/useAuth.js';
import { getFormErrors } from '../api/client.js';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import AuthLink from '../components/auth/AuthLink.jsx';
import FormMessage from '../components/ui/FormMessage.jsx';
import PasswordField from '../components/ui/PasswordField.jsx';
import { takeLogoutReason } from '../utils/logoutReason.js';

export default function LoginPage() {
  const { login } = useAuth();

  // "Controlled" inputs: React state is the single source of truth for what's typed.
  const [form, setForm] = useState({ email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  // Shown once, e.g. "Your password was changed, so you were logged out here." (read on first render)
  const [logoutReason] = useState(takeLogoutReason);

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined })); // clear that field's error as they type
  }

  async function handleSubmit(event) {
    event.preventDefault(); // stop the browser's default full-page form submit
    setSubmitting(true);
    setError('');
    setFieldErrors({});
    try {
      // On success the user is stored in AuthProvider, and PublicOnlyRoute redirects us
      // (back to the page we wanted, or to our home screen). Nothing else to do here.
      await login(form);
    } catch (err) {
      const { formError, fieldErrors: errorsByField } = getFormErrors(err);
      setError(formError);
      setFieldErrors(errorsByField);
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Welcome back 👋"
      subtitle="Log in to continue."
      footer={
        <>
          New here?{' '}
          <AuthLink to="/signup">Create an account</AuthLink>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        <VStack gap={4}>
          <FormMessage tone="info" text={!error && logoutReason} />
          <FormMessage text={error} />
          <TextInput
            label="Email"
            htmlName="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={form.email}
            onChange={(value) => setField('email', value)}
            status={fieldErrors.email ? { type: 'error', message: fieldErrors.email } : undefined}
            required
          />
          <PasswordField
            label="Password"
            htmlName="password"
            autoComplete="current-password"
            value={form.password}
            onChange={(value) => setField('password', value)}
            error={fieldErrors.password}
            required
          />
          {/* Keeps the email they already typed */}
          <div className="-my-2 text-right">
            <AuthLink to="/forgot-password" state={{ email: form.email }}>
              Forgot password?
            </AuthLink>
          </div>
          <Button type="submit" variant="primary" size="lg" width="100%" isLoading={submitting} label="Log in" />
        </VStack>
      </form>
    </AuthLayout>
  );
}
