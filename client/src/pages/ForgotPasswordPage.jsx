// "Forgot password?" from the login page. Step 1: ask for a code. Step 2: code + new password.
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import RequestCodeForm from '../components/auth/RequestCodeForm.jsx';
import ResetPasswordForm from '../components/auth/ResetPasswordForm.jsx';

export default function ForgotPasswordPage() {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email ?? ''); // already typed on the login page
  const [step, setStep] = useState('ask'); // 'ask' | 'sent' | 'have-code'

  const backToLogin = (
    <Link to="/login" className="font-semibold text-accent hover:underline">
      Back to log in
    </Link>
  );

  if (step === 'ask') {
    return (
      <AuthLayout
        title="Forgot password?"
        subtitle="We'll email you a code to set a new one."
        footer={
          <>
            {backToLogin} ·{' '}
            <Link to="/signup" className="font-semibold text-accent hover:underline">
              Create an account
            </Link>
          </>
        }
      >
        <RequestCodeForm email={email} onEmailChange={setEmail} onSent={() => setStep('sent')} onHaveCode={() => setStep('have-code')} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={step === 'sent' ? 'Check your email 📬' : 'Set a new password'}
      subtitle={
        <>
          {step === 'sent' ? (
            <>
              We've sent a 6-digit code to <strong className="break-all text-ink">{email}</strong>. It works for 15 minutes. Can't see
              it? Look in spam too.
            </>
          ) : (
            <>
              Enter the newest code we sent to <strong className="break-all text-ink">{email}</strong>.
            </>
          )}{' '}
          <button type="button" onClick={() => setStep('ask')} className="font-semibold text-accent hover:underline">
            Change email
          </button>
        </>
      }
      footer={backToLogin}
    >
      <ResetPasswordForm email={email} justSent={step === 'sent'} />
    </AuthLayout>
  );
}
