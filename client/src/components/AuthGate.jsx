// Shows a loader while we check the login cookie, or a retry screen if the server can't be reached.
// Only renders the actual pages once we KNOW whether someone is logged in.
import { useAuth } from '../hooks/useAuth.js';
import FullPageStatus from './FullPageStatus.jsx';
import MessageScreen from './MessageScreen.jsx';

export default function AuthGate({ children }) {
  const { status, retry } = useAuth();

  if (status === 'loading') {
    return <FullPageStatus message="Loading Study Buddy…" />;
  }

  if (status === 'error') {
    return (
      <MessageScreen
        isError
        title="Can't reach the server 😴"
        text="Check your internet connection and try again."
        action={
          <button type="button" onClick={retry} className="plain-blue-button">
            Try again
          </button>
        }
      />
    );
  }

  return children;
}
