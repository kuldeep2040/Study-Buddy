import { Link } from 'react-router-dom';
import MessageScreen from '../components/MessageScreen.jsx';

export default function NotFoundPage() {
  return (
    <MessageScreen
      title="Page not found 🧭"
      action={
        <Link to="/" className="plain-blue-button">
          Go to the home screen
        </Link>
      }
    />
  );
}
