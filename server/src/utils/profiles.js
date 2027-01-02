// One account can have two PROFILES: student and supporter (like switching profiles on Instagram).
//   role                  the one chosen at signup; never changes
//   roles                 both, once the second profile was added; missing = only `role`
//   onboardingCompletedAt the signup profile is set up
//   secondProfileReadyAt  the added profile is set up
// The server never needs to know which profile someone is LOOKING at: each route asks for the one it
// belongs to (requireRole), and supporter routes still check the link to that student every time.

/** The profiles this person has, e.g. ['student', 'supporter'] (a just-added one may not be set up yet). */
export function rolesOf(user) {
  return user.roles?.length ? [...user.roles] : [user.role];
}

/** The profiles that are ready to use (set up). The app lets you switch between these. */
export function readyRolesOf(user) {
  return rolesOf(user).filter((role) => (role === user.role ? user.onboardingCompletedAt : user.secondProfileReadyAt));
}
