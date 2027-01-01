// Forgot password, step 1: "email me a code".
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { requestResetCode } from '../../api/auth.js';
import { getFormErrors } from '../../api/client.js';
import FormMessage from '../ui/FormMessage.jsx';

/** onSent(): the code was asked for. onHaveCode(): skip to step 2 with a code from before. */
export default function RequestCodeForm({ email, onEmailChange, onSent, onHaveCode }) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [emailError, setEmailError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError('');
    setEmailError('');
    try {
      await requestResetCode(email);
      onSent();
    } catch (err) {
      const { formError, fieldErrors } = getFormErrors(err);
      setError(formError);
      setEmailError(fieldErrors.email ?? '');
      setSending(false);
    }
  }

  function handleHaveCode() {
    if (email.includes('@')) onHaveCode();
    else setEmailError('Please enter your email first');
  }

  return (
    <form onSubmit={handleSubmit} noValidate data-testid="request-code">
      <VStack gap={4}>
        <FormMessage text={error} />
        <TextInput
          label="Email"
          htmlName="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(value) => {
            onEmailChange(value);
            setEmailError('');
          }}
          status={emailError ? { type: 'error', message: emailError } : undefined}
          required
        />
        <VStack gap={2}>
          <Button type="submit" variant="primary" size="lg" width="100%" isLoading={sending} label="Email me a code" />
          {/* Phones may close the app while you read the email; this brings you back to step 2. */}
          <Button variant="ghost" width="100%" onClick={handleHaveCode} label="I already have a code" />
        </VStack>
      </VStack>
    </form>
  );
}
