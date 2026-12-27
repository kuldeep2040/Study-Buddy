// Forgot password, step 1: "email me a code".
import { useState } from 'react';
import { requestResetCode } from '../../api/auth.js';
import { getFormErrors } from '../../api/client.js';
import TextField from '../ui/TextField.jsx';
import Button from '../ui/Button.jsx';
import Alert from '../ui/Alert.jsx';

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
    <form onSubmit={handleSubmit} className="space-y-4" noValidate data-testid="request-code">
      <Alert tone="error">{error}</Alert>
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        value={email}
        onChange={(event) => {
          onEmailChange(event.target.value);
          setEmailError('');
        }}
        error={emailError}
        required
      />
      <Button type="submit" size="lg" loading={sending} className="w-full">
        Email me a code
      </Button>
      {/* Phones may close the app while you read the email; this brings you back to step 2. */}
      <Button variant="ghost" type="button" onClick={handleHaveCode} className="w-full">
        I already have a code
      </Button>
    </form>
  );
}
