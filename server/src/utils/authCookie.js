// Everything about the login cookie in one place.
import jwt from 'jsonwebtoken';
import { env, isProduction } from '../config/env.js';

export const AUTH_COOKIE_NAME = 'sb_token';

function baseCookieOptions() {
  return {
    httpOnly: true, // browser JavaScript can't read it → safe from XSS token theft
    secure: isProduction, // HTTPS-only in production (localhost is plain http)
    sameSite: 'lax', // not sent on cross-site POSTs → protects against CSRF
    path: '/',
  };
}

/**
 * Creates a signed JWT for this user: the user id ("sub" = subject) and the account's
 * tokenVersion ("v"). Changing the password raises tokenVersion, which makes every older
 * token stop working (see requireAuth): that's how "log out on other devices" works.
 */
export function createAuthToken(userId, tokenVersion = 0) {
  return jwt.sign({ sub: String(userId), v: tokenVersion }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

// Logged in by an older cookie than this? Then the next request gets a fresh one.
const RENEW_AFTER_MS = 24 * 60 * 60 * 1000;

/**
 * Is it time to give this (valid) login a fresh 7 days? So someone who uses the app at least once a week
 * is never logged out in the middle, which would also stop the notifications on their phone.
 */
export function shouldRenewToken({ iat }) {
  return Date.now() - iat * 1000 > RENEW_AFTER_MS;
}

/** Checks the signature + expiry. Returns the payload, or throws if invalid/expired. */
export function verifyAuthToken(token) {
  return jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
}

export function setAuthCookie(res, token) {
  // Make the cookie expire at exactly the same moment as the token inside it.
  const { exp } = jwt.decode(token);
  res.cookie(AUTH_COOKIE_NAME, token, { ...baseCookieOptions(), expires: new Date(exp * 1000) });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, baseCookieOptions());
}
