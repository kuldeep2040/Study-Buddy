// A blue link between the login, signup and forgot password pages, tall enough to tap easily.
import { Link } from 'react-router-dom';

export default function AuthLink(props) {
  return <Link className="inline-flex min-h-11 items-center font-semibold text-(--color-text-accent) hover:underline" {...props} />;
}
