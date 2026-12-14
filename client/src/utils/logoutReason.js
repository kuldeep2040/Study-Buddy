// Why was this device logged out? Shown once on the login page, so the user isn't left wondering.
// Today there's one reason: the password was changed (here or on another device), which logs out
// every other device. The server marks that 401 with code 'password-changed'.
const KEY = 'studybuddy:logoutReason';

export const LOGOUT_REASON_TEXT = {
  'password-changed': 'Your password was changed, so you were logged out here. Please log in with the new password.',
};

/** Remember the reason from a 401 answer (if it has one we know). */
export function rememberLogoutReason(error) {
  const code = error?.response?.data?.error?.code;
  if (!LOGOUT_REASON_TEXT[code]) return;
  try {
    sessionStorage.setItem(KEY, code);
  } catch {
    /* private mode: just no message */
  }
}

/** Read the reason once (and forget it). Returns its text or ''. */
export function takeLogoutReason() {
  try {
    const code = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return LOGOUT_REASON_TEXT[code] || '';
  } catch {
    return '';
  }
}
