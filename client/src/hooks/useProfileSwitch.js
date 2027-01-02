// The two profiles of this account: which one is open, and switching to the other.
import { useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { homePathFor, otherProfile, PROFILE_NAME, profileOfPath, profilesOf } from '../utils/roles.js';
import { useAuth } from './useAuth.js';

export function useProfileSwitch() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const active = profileOfPath(pathname);
  const other = otherProfile(active);
  const canSwitch = profilesOf(user).includes(other);

  const switchProfile = useCallback(() => {
    // `profileNote` is shown for a moment on the page that opens (layout/ProfileNote.jsx).
    if (canSwitch) navigate(homePathFor(other), { state: { profileNote: `Switched to ${PROFILE_NAME[other]}` } });
  }, [canSwitch, navigate, other]);

  return useMemo(() => ({ active, other, canSwitch, switchProfile }), [active, other, canSwitch, switchProfile]);
}
