// Door guard #2: "Do you have the profile this needs?" (one account can be student AND supporter)
// Always used AFTER requireAuth.
// Usage: router.post('/start', requireAuth, requireRole('student'), controller.start)
import { AppError } from '../utils/AppError.js';
import { noteSecurity } from './requestLog.js';

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.some((role) => req.user.roles.includes(role))) {
      noteSecurity(req, 'role-denied', { needs: allowedRoles.join('|') });
      throw new AppError(403, "You don't have access to this");
    }
    next();
  };
}
