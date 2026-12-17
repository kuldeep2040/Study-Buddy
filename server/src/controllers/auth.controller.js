// HTTP layer for auth: read validated input → call the service → set cookie → respond.
import * as authService from '../services/auth.service.js';
import { setAuthCookie, clearAuthCookie } from '../utils/authCookie.js';
import { maskEmail } from '../utils/logger.js';
import { noteSecurity } from '../middleware/requestLog.js';

// Account actions are logged as security events (middleware/requestLog.js): who (id, masked email,
// IP), never the password. A failed try is 'warn', a normal one 'info'.

/** Runs `action`; if it throws with one of `statuses`, notes `event` first. */
async function noteFailure(req, statuses, event, fields, action) {
  try {
    return await action();
  } catch (error) {
    if (statuses.includes(error?.statusCode)) noteSecurity(req, event, fields);
    throw error;
  }
}

export async function signup(req, res) {
  const email = maskEmail(req.valid.body.email);
  const { user, token } = await noteFailure(req, [409], 'signup-email-taken', { email }, () => authService.signup(req.valid.body));
  noteSecurity(req, 'signup', { newUser: user.id, newRole: user.role, email }, 'info');
  setAuthCookie(res, token);
  res.status(201).json({ user });
}

export async function login(req, res) {
  const email = maskEmail(req.valid.body.email);
  const { user, token } = await noteFailure(req, [401], 'login-failed', { email }, () => authService.login(req.valid.body));
  noteSecurity(req, 'login', { loginUser: user.id, loginRole: user.role, email }, 'info');
  setAuthCookie(res, token);
  res.json({ user });
}

export async function changePassword(req, res) {
  const { user, token } = await noteFailure(req, [400, 409], 'password-change-refused', {}, () =>
    authService.changePassword(req.user.id, req.valid.body),
  );
  noteSecurity(req, 'password-changed', {}, 'info'); // every other device is now logged out
  setAuthCookie(res, token); // this device gets a new token; every other device is logged out
  res.json({ user });
}

export function logout(req, res) {
  // No requireAuth here (logging out must always work), so there's no user id; the IP is logged.
  noteSecurity(req, 'logout', {}, 'info');
  clearAuthCookie(res);
  res.json({ message: 'Logged out' });
}

export function me(req, res) {
  // req.user was loaded from the database by requireAuth
  res.json({ user: req.user });
}
