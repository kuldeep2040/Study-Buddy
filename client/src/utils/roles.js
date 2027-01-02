// One account can have two profiles, student and supporter, and switch between them like on Instagram
// (profile menu, or a double tap on the avatar). Which one you're looking at = which page you're on:
// everything under /supporter is the supporter profile, the rest is the student one.
const HOME_BY_ROLE = {
  student: '/',
  supporter: '/supporter',
};
export const PROFILE_NAME = { student: 'Student', supporter: 'Supporter' };

export function homePathFor(role) {
  return HOME_BY_ROLE[role] ?? '/login';
}

/** The profiles that are set up and can be opened, e.g. ['student', 'supporter']. */
export function profilesOf(user) {
  // `readyRoles` is missing only while an older server is still running (a deploy in progress).
  return user.readyRoles ?? (user.onboardingCompleted ? [user.role] : []);
}

export const otherProfile = (profile) => (profile === 'student' ? 'supporter' : 'student');
export const profileOfPath = (pathname) => (/^\/supporter(\/|$)/.test(pathname) ? 'supporter' : 'student');

// The app opens on the profile used last (on this device).
const LAST_KEY = 'studybuddy:lastProfile';

/** Only kept for people with two profiles. */
export function rememberProfile(user, profile) {
  try {
    if (profilesOf(user).length > 1) localStorage.setItem(LAST_KEY, profile);
    else localStorage.removeItem(LAST_KEY);
  } catch {
    /* storage blocked: the app opens on the signup profile */
  }
}

function lastProfile() {
  try {
    return localStorage.getItem(LAST_KEY);
  } catch {
    return null;
  }
}

/** Where this person lands after logging in, or after opening a page they can't see. */
export function startPathFor(user) {
  const profiles = profilesOf(user);
  return homePathFor(profiles.includes(lastProfile()) ? lastProfile() : user.role);
}

/**
 * Called once, before the app is drawn: the phone's app icon always opens "/", the student's Home. Was the
 * supporter profile used last? Then start there. (If this person can't open it, ProtectedRoute
 * corrects that.) A tapped notification opens "/?from=notification": always the student's Home,
 * because notifications are about your own study and boosts.
 */
export function openLastProfile() {
  if (window.location.pathname !== '/') return;
  if (window.location.search.includes('from=notification')) window.history.replaceState(null, '', '/');
  else if (lastProfile() === 'supporter') window.history.replaceState(null, '', '/supporter');
}
