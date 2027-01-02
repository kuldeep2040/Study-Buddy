// Route guard for private pages.
//   Not logged in         → /login (and remember where they wanted to go)
//   Onboarding not done   → /onboarding
//   Profile they don't have → their own home (a supporter opening "/" lands on "/supporter")
//   Otherwise             → show the page (<Outlet /> = the nested route's element)
// NOTE: this is for a nice user experience only. Real security is on the SERVER, which checks
// the profile and links on every request.
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { profilesOf, startPathFor } from '../utils/roles.js';

// `profile`: 'student' | 'supporter'; left out = any logged-in user.
export default function ProtectedRoute({ profile }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!user.onboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
  }

  if (profile && !profilesOf(user).includes(profile)) {
    return <Navigate to={startPathFor(user)} replace />;
  }

  return <Outlet />;
}
