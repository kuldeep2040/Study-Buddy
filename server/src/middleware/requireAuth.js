// Door guard #1: "Are you logged in?"
// Reads the JWT from the cookie, checks its signature, then LOADS THE USER FROM THE DATABASE.
// (So a deleted account stops working immediately, even if its token hasn't expired yet.)
// A login older than a day is renewed here (7 more days), at most about once a day.
// On success: req.user = { id, name, email, role, roles, readyRoles, … } (roles: utils/profiles.js)
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { AUTH_COOKIE_NAME, clearAuthCookie, createAuthToken, setAuthCookie, shouldRenewToken, verifyAuthToken } from '../utils/authCookie.js';
import { readyRolesOf, rolesOf } from '../utils/profiles.js';
import { noteSecurity } from './requestLog.js';

export async function requireAuth(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token) {
    throw new AppError(401, 'Please log in to continue');
  }

  let payload;
  try {
    payload = verifyAuthToken(token);
  } catch (error) {
    // Tampered, expired, or signed with an old secret. Expired is normal (7 days); the rest is suspicious.
    noteSecurity(req, error?.name === 'TokenExpiredError' ? 'token-expired' : 'token-invalid', {}, error?.name === 'TokenExpiredError' ? 'info' : 'warn');
    throw new AppError(401, 'Your login has expired. Please log in again.');
  }

  if (!mongoose.isValidObjectId(payload.sub)) {
    noteSecurity(req, 'token-bad-user-id');
    throw new AppError(401, 'Please log in again');
  }

  const user = await User.findById(payload.sub).lean();
  if (!user) {
    noteSecurity(req, 'token-user-gone', { claimedUser: payload.sub }); // e.g. a deleted account
    throw new AppError(401, 'Please log in again');
  }

  // The password was changed after this token was made (old tokens have no `v` → 0).
  // This token will never work again, so also delete the cookie (otherwise the browser keeps
  // sending it, and the app would show "your password was changed" on every start).
  if ((payload.v ?? 0) !== (user.tokenVersion ?? 0)) {
    clearAuthCookie(res);
    noteSecurity(req, 'token-revoked', { claimedUser: payload.sub }, 'info'); // old device after a password change
    throw new AppError(401, 'Your password was changed, so please log in again.', undefined, 'password-changed');
  }

  // GET only: a password change (POST) sets its own new cookie, which this one must not replace.
  if (req.method === 'GET' && shouldRenewToken(payload)) setAuthCookie(res, createAuthToken(user._id, user.tokenVersion));

  req.user = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    roles: rolesOf(user),
    readyRoles: readyRolesOf(user),
    onboardingCompleted: Boolean(user.onboardingCompletedAt),
  };
  next();
}
