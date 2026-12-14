// Door guard #1: "Are you logged in?"
// Reads the JWT from the cookie, checks its signature, then LOADS THE USER FROM THE DATABASE.
// (So a deleted account stops working immediately, even if its token hasn't expired yet.)
// On success: req.user = { id, name, email, role }
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { AUTH_COOKIE_NAME, clearAuthCookie, verifyAuthToken } from '../utils/authCookie.js';

export async function requireAuth(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token) {
    throw new AppError(401, 'Please log in to continue');
  }

  let payload;
  try {
    payload = verifyAuthToken(token);
  } catch {
    // Tampered, expired, or signed with an old secret
    throw new AppError(401, 'Your login has expired. Please log in again.');
  }

  if (!mongoose.isValidObjectId(payload.sub)) {
    throw new AppError(401, 'Please log in again');
  }

  const user = await User.findById(payload.sub).lean();
  if (!user) {
    throw new AppError(401, 'Please log in again');
  }

  // The password was changed after this token was made (old tokens have no `v` → 0).
  // This token will never work again, so also delete the cookie (otherwise the browser keeps
  // sending it, and the app would show "your password was changed" on every start).
  if ((payload.v ?? 0) !== (user.tokenVersion ?? 0)) {
    clearAuthCookie(res);
    throw new AppError(401, 'Your password was changed, so please log in again.', undefined, 'password-changed');
  }

  req.user = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    onboardingCompleted: Boolean(user.onboardingCompletedAt),
  };
  next();
}
