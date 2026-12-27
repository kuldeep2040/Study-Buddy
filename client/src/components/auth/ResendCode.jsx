// "Send a new code", with a 60-second wait so people give the first email time to arrive.
import { useEffect, useState } from 'react';
import { requestResetCode } from '../../api/auth.js';
import { getErrorMessage } from '../../api/client.js';
import Button from '../ui/Button.jsx';

const WAIT_SECONDS = 60;

export default function ResendCode({ email, justSent }) {
  const [secondsLeft, setSecondsLeft] = useState(justSent ? WAIT_SECONDS : 0);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');

  const waiting = secondsLeft > 0;
  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setInterval(() => setSecondsLeft((seconds) => seconds - 1), 1000);
    return () => clearInterval(timer);
  }, [waiting]);

  async function handleResend() {
    setSending(true);
    setMessage('');
    try {
      await requestResetCode(email);
      setSecondsLeft(WAIT_SECONDS);
      setMessage('A new code is on its way. Older codes no longer work.');
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="text-center">
      <Button variant="ghost" type="button" onClick={handleResend} loading={sending} disabled={waiting} className="w-full">
        {waiting ? `Send a new code (in ${secondsLeft}s)` : 'Send a new code'}
      </Button>
      <p role="status" className="text-sm text-muted">
        {message}
      </p>
    </div>
  );
}
