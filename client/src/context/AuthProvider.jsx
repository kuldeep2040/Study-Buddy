// Holds "who is logged in?" for the WHOLE app, so any component can ask without passing props around.
//
// On app start we call GET /api/auth/me:
//   - 200 → the cookie is valid, we know the user
//   - 401 → not logged in (normal, not an error)
//   - anything else (server down / asleep too long) → show a "try again" screen
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './authContext.js';
import * as authApi from '../api/auth.js';
import { api } from '../api/client.js';
import { clearAllCache } from '../api/cache.js';
import { dropDeviceSubscription, forgetDeviceOnLogout, syncPushForStudent } from '../utils/pushAccount.js';
import { profilesOf } from '../utils/roles.js';
import { rememberLogoutReason } from '../utils/logoutReason.js';

// "Log out" pressed while offline: the server never cleared the login cookie (and JavaScript can't
// — it's httpOnly), so the next app start would log straight back in. We remember the unfinished
// logout here and finish it before anything else on the next start.
const PENDING_LOGOUT_KEY = 'studybuddy:pendingLogout';
function hasPendingLogout() {
  try {
    return localStorage.getItem(PENDING_LOGOUT_KEY) === '1';
  } catch {
    return false;
  }
}
function setPendingLogout(pending) {
  try {
    if (pending) localStorage.setItem(PENDING_LOGOUT_KEY, '1');
    else localStorage.removeItem(PENDING_LOGOUT_KEY);
  } catch {
    /* ignore */
  }
}

/** On app start: finish an unfinished logout first (→ null = logged out), else ask who is logged in. */
async function checkWhoIsLoggedIn() {
  if (hasPendingLogout()) {
    try {
      await authApi.logout();
      setPendingLogout(false);
    } catch {
      /* still offline: stay logged out here, and try again next start */
    }
    return null;
  }
  return authApi.getMe();
}

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'

  // Changing this number re-runs the "who is logged in?" check (used by the Try again button).
  const [checkCount, setCheckCount] = useState(0);

  // Ask the server who is logged in.
  useEffect(() => {
    // If this effect is cleaned up before the answer arrives (e.g. React StrictMode runs effects
    // twice in development), ignore the late answer so it can't overwrite newer state.
    let ignore = false;

    checkWhoIsLoggedIn()
      .then((me) => {
        if (ignore) return;
        setUser(me);
        setStatus('ready');
      })
      .catch((error) => {
        if (ignore) return;
        if (error.response?.status === 401) {
          setUser(null); // simply not logged in — that's normal
          setStatus('ready');
          rememberLogoutReason(error); // e.g. "your password was changed" → shown on the login page
          // …but if this device still gets a (now logged-out) student's pushes, stop them.
          dropDeviceSubscription();
        } else {
          setStatus('error'); // server unreachable
        }
      });

    return () => {
      ignore = true;
    };
  }, [checkCount]);

  // "Try again" button on the can't-reach-server screen.
  const retry = useCallback(() => {
    setStatus('loading');
    setCheckCount((count) => count + 1);
  }, []);

  // If ANY later request says 401 (e.g. the login expired after 7 days), forget the user.
  // ProtectedRoute then sends them to the login page automatically.
  useEffect(() => {
    const interceptorId = api.interceptors.response.use(
      (response) => response,
      (error) => {
        const url = error.config?.url || '';
        if (error.response?.status === 401 && !url.startsWith('/auth/')) {
          setUser(null);
          rememberLogoutReason(error);
          dropDeviceSubscription(); // the expired login's pushes must not reach whoever logs in next
        }
        return Promise.reject(error);
      },
    );
    return () => api.interceptors.response.eject(interceptorId);
  }, []);

  // A student with notifications on: tell the server this device's current push address
  // (it may have changed since last time). If they went off by themselves (logout, login expiry, the
  // browser lost the address), switch them back on. Runs once per login / app start.
  // Someone who only supports, on a device a student used before: drop that student's leftover push address.
  const studies = Boolean(user) && profilesOf(user).includes('student');
  const pushUserId = studies ? user.id : null;
  const onlySupports = Boolean(user) && !studies && user.role === 'supporter';
  useEffect(() => {
    if (!pushUserId) return undefined;
    syncPushForStudent(pushUserId);
    // Back in the app, maybe from the phone's settings: notifications may have been blocked or allowed there.
    const onVisible = () => document.visibilityState === 'visible' && syncPushForStudent(pushUserId, { onlyIfChanged: true });
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [pushUserId]);
  useEffect(() => {
    if (onlySupports) dropDeviceSubscription();
  }, [onlySupports]);

  const login = useCallback(async (credentials) => {
    const loggedInUser = await authApi.login(credentials);
    setPendingLogout(false); // a fresh login replaces any unfinished logout
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const signup = useCallback(async (details) => {
    const newUser = await authApi.signup(details);
    setPendingLogout(false);
    setUser(newUser);
    return newUser;
  }, []);

  // Forgot password: a correct code + new password also logs you in.
  const resetPassword = useCallback(async (details) => {
    const loggedInUser = await authApi.resetPassword(details);
    setPendingLogout(false);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      // First (while still logged in): remove this device's push address, so whoever logs in
      // here next doesn't receive our notifications.
      await forgetDeviceOnLogout();
      await authApi.logout();
    } catch {
      setPendingLogout(true); // offline / server down: finish it on the next app start
    } finally {
      setUser(null); // even if the request fails, log out locally
    }
  }, []);

  // Another account (or none) → forget every remembered answer (api/cache.js), so nobody on a
  // shared phone ever sees the previous person's data. (Login/logout requests clear it too; this
  // also covers being logged out by the server, e.g. after a password change elsewhere.)
  const userId = user?.id ?? null;
  useEffect(() => {
    clearAllCache();
  }, [userId]);

  // For when the server sends back a fresh user object (e.g. after finishing onboarding).
  const updateUser = useCallback((updated) => setUser(updated), []);

  // useMemo: only create a new value object when something actually changed,
  // so components using useAuth() don't re-render for no reason.
  const value = useMemo(
    () => ({ user, status, login, signup, resetPassword, logout, retry, updateUser }),
    [user, status, login, signup, resetPassword, logout, retry, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
