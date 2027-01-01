import { useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { useAuth } from '../hooks/useAuth.js';
import { getFormErrors } from '../api/client.js';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import AuthLink from '../components/auth/AuthLink.jsx';
import RolePicker from '../components/RolePicker.jsx';
import FormMessage from '../components/ui/FormMessage.jsx';
import Icon from '../components/ui/Icon.jsx';
import PasswordField from '../components/ui/PasswordField.jsx';

export default function SignupPage() {
  const { signup } = useAuth();

  // confirmPassword stays in the browser: it's only there to catch a typo (the server gets one copy).
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', role: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    // Quick friendly check in the browser. The SERVER still validates everything (never trust the client).
    if (!form.role) {
      setFieldErrors({ role: 'Please choose whether you are a student or a supporter' });
      return;
    }
    if (form.password !== form.confirmPassword) {
      setFieldErrors({ confirmPassword: "The two passwords don't match. Please type them again." });
      return;
    }

    setSubmitting(true);
    setError('');
    setFieldErrors({});
    try {
      await signup(form); // on success, PublicOnlyRoute redirects to the right home screen
    } catch (err) {
      const { formError, fieldErrors: errorsByField } = getFormErrors(err);
      setError(formError);
      setFieldErrors(errorsByField);
      setSubmitting(false);
    }
  }

  // What every box below needs: its value, and what to do when it changes.
  const field = (name) => ({
    htmlName: name,
    value: form[name],
    onChange: (value) => setField(name, value),
    required: true,
  });
  const status = (name) => (fieldErrors[name] ? { type: 'error', message: fieldErrors[name] } : undefined);

  return (
    <AuthLayout
      title="Create your account"
      subtitle="It takes less than a minute."
      footer={
        <>
          Already have an account?{' '}
          <AuthLink to="/login">Log in</AuthLink>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        <VStack gap={4}>
          <FormMessage text={error} />
          <RolePicker value={form.role} onChange={(role) => setField('role', role)} error={fieldErrors.role} />
          <TextInput label="Your name" autoComplete="name" maxLength={50} status={status('name')} {...field('name')} />
          <TextInput
            label="Email"
            type="email"
            autoComplete="email"
            inputMode="email"
            status={status('email')}
            {...field('email')}
          />
          <PasswordField
            label="Password"
            autoComplete="new-password"
            hint="At least 8 characters."
            maxLength={72}
            error={fieldErrors.password}
            {...field('password')}
          />
          <PasswordField
            label="Confirm password"
            autoComplete="new-password"
            hint="Type the same password again."
            maxLength={72}
            error={fieldErrors.confirmPassword}
            {...field('confirmPassword')}
          />
          {form.role === 'student' && (
            <Banner
              role="status"
              status="info"
              icon={<Icon name="lock" className="h-5 w-5" />}
              title={
                <>
                  Your data is private. Nobody can see it unless <strong>you</strong> share an invite code with them.
                </>
              }
            />
          )}
          <Button type="submit" variant="primary" size="lg" width="100%" isLoading={submitting} label="Create account" />
        </VStack>
      </form>
    </AuthLayout>
  );
}
