// "Forgot password?" from the login page. Step 1: ask for a code. Step 2: code + new password.
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import AuthLink from '../components/auth/AuthLink.jsx';
import RequestCodeForm from '../components/auth/RequestCodeForm.jsx';
import ResetPasswordForm from '../components/auth/ResetPasswordForm.jsx';

export default function ForgotPasswordPage() {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email ?? ''); // already typed on the login page
  const [step, setStep] = useState('ask'); // 'ask' | 'sent' | 'have-code'

  const backToLogin = <AuthLink to="/login">Back to log in</AuthLink>;
  const emailInBold = <strong className="font-semibold wrap-anywhere text-(--color-text-primary)">{email}</strong>;

  if (step === 'ask') {
    return (
      <AuthLayout
        title="Forgot password?"
        subtitle="We'll email you a code to set a new one."
        footer={
          <>
            {backToLogin} · <AuthLink to="/signup">Create an account</AuthLink>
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
              We've sent a 6-digit code to {emailInBold}. It works for 15 minutes. Can't see it? Look in spam too.
            </>
          ) : (
            <>Enter the newest code we sent to {emailInBold}.</>
          )}
          <button
            type="button"
            onClick={() => setStep('ask')}
            className="-mb-2 flex min-h-11 cursor-pointer items-center font-semibold text-(--color-text-accent) hover:underline"
          >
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
