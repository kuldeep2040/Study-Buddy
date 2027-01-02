// Rate limits: "you've tried too many times, please wait N minutes" (HTTP 429 Too Many Requests).
// Beginner guide: docs/rate-limiting.md
//
// How express-rate-limit works, in short:
//   - rateLimit({...}) returns a MIDDLEWARE. Put it in a route, before the controller.
//   - For every request it works out a KEY: "who is this?" (an IP address, an email, a user id).
//   - It keeps a COUNTER per key in a STORE. The default store is the server's memory: a simple
//     map like { 'email:ravi@gmail.com': 3 }. Each counter resets when its WINDOW (e.g. 15 min) ends.
//   - Counter under the limit → next() → the request goes on as normal.
//     Counter over the limit → our `handler` runs instead and the controller is never reached
//     (so a blocked login doesn't even check the password).
//   - skipSuccessfulRequests: the counter goes up when the request arrives, and goes back DOWN
//     if the answer turned out to be a success (status < 400). So only FAILURES really count:
//     a student who types the right password never gets closer to the limit.
//
// Memory store, on purpose: we run ONE server on Render, so one memory is enough, and it's the
// fastest. The cost: a restart or deploy wipes the counters (an attacker gets a fresh window).
// That's acceptable for us; with several servers we'd need a shared store (e.g. Redis or MongoDB).
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { connectionIp } from '../utils/connectionIp.js';
import { maskEmail } from '../utils/logger.js';
import { noteSecurity } from './requestLog.js';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

// "Please wait 12 minutes" from the moment this key's window ends.
function waitText(req) {
  const msLeft = (req.rateLimit?.resetTime?.getTime() ?? Date.now()) - Date.now();
  const minutes = Math.max(1, Math.ceil(msLeft / MINUTE));
  if (minutes > 90) return `${Math.ceil(minutes / 60)} hours`;
  return minutes === 1 ? '1 minute' : `${minutes} minutes`;
}

/**
 * Our wrapper around rateLimit() so every limit behaves the same way:
 *   - answers in OUR error format { error: { message } } (via AppError → errorHandler),
 *   - sends the standard RateLimit headers (draft-8) + Retry-After so any client can see
 *     how many tries are left and when to retry,
 *   - can be switched off with RATE_LIMITS=off (only for local test servers).
 */
function makeLimiter({ name, windowMs, limit, keyGenerator, message, ...options }) {
  if (env.RATE_LIMITS === 'off') {
    return (req, res, next) => next();
  }

  return rateLimit({
    windowMs, // how long one window lasts
    limit, // how many (counted) requests a key may make in one window
    keyGenerator, // who is counted; leave it out to count by IP address
    identifier: name, // names this limit in the RateLimit-Policy header
    standardHeaders: 'draft-8', // RateLimit + RateLimit-Policy headers (the modern standard)
    legacyHeaders: false, // no old X-RateLimit-* headers
    // Over the limit: hand an AppError to our central errorHandler, like every other error.
    // (express-rate-limit has already set the status and the Retry-After header by then.)
    handler: (req, res, next) => {
      noteSecurity(req, 'rate-limited', { limit: name, email: maskEmail(req.valid?.body?.email) });
      next(new AppError(429, message(waitText(req))));
    },
    ...options,
  });
}

/**
 * A limit per IP address = two limits, one after the other:
 *   1. `limit` per VISITOR (req.ip, the default key).
 *   2. `connectionLimit` per address that really connected to Render. Needed because a script that
 *      calls Render directly can write a new made-up visitor address in every request. Much higher,
 *      because everyone who uses the app arrives through the same few Vercel addresses.
 * Tries stopped by 1 never reach 2, so one person can't use up the shared limit for everybody.
 * ipKeyGenerator: one home with IPv6 has billions of addresses, so it counts the whole home as one.
 */
function makeIpLimiter({ name, connectionLimit, ...options }) {
  return [
    makeLimiter({ ...options, name }),
    makeLimiter({ ...options, name: `${name}-connection`, limit: connectionLimit, keyGenerator: (req) => `connection:${ipKeyGenerator(connectionIp(req))}` }),
  ];
}

// ─── Login ──────────────────────────────────────────────────────────────────────────────
// 1) Per ACCOUNT: 5 wrong passwords for the same email in 15 minutes → that email has to wait.
//    This is what stops someone guessing a student's password, from any number of devices.
//    The key is the email AFTER validation (trimmed + lower-case), so " Ravi@Gmail.com" and
//    "ravi@gmail.com" share one counter. That's why it runs after validate() in auth.routes.js.
//    Trade-off: someone could lock a student out for up to 15 minutes on purpose by typing
//    wrong passwords. Short and harmless, so most apps accept it.
export const loginPerAccountLimit = makeLimiter({
  name: 'login-account',
  windowMs: 15 * MINUTE,
  limit: 5,
  skipSuccessfulRequests: true, // only wrong passwords count
  keyGenerator: (req) => `email:${req.valid.body.email}`,
  message: (wait) => `Too many wrong passwords for this account. Please wait ${wait} and try again.`,
});

// 2) Per IP address (the default key): 30 failed logins in 15 minutes from one network. This
//    catches someone trying ONE password on MANY accounts, which the per-account limit can't see.
//    Generous, because people at one school or on one mobile network can share an IP address.
export const loginPerIpLimit = makeIpLimiter({
  name: 'login-ip',
  windowMs: 15 * MINUTE,
  limit: 30,
  connectionLimit: 300,
  skipSuccessfulRequests: true,
  message: (wait) => `Too many login attempts from your network. Please wait ${wait} and try again.`,
});

// ─── Signup ─────────────────────────────────────────────────────────────────────────────
// Per IP: 10 tries an hour that passed validation (new accounts AND "email already exists").
// Counting the "already exists" answers too stops a script from using signup to test which
// emails have an account. A family never comes close to 10 in an hour.
export const signupLimit = makeIpLimiter({
  name: 'signup',
  windowMs: HOUR,
  limit: 10,
  connectionLimit: 100,
  message: (wait) => `Too many sign-ups from your network. Please wait ${wait} and try again.`,
});

// ─── Change password ────────────────────────────────────────────────────────────────────
// Per ACCOUNT: 5 wrong "current password" tries in 15 minutes. Without this, someone holding an
// unlocked, logged-in phone could use this form to guess the password.
export const changePasswordLimit = makeLimiter({
  name: 'change-password',
  windowMs: 15 * MINUTE,
  limit: 5,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `user:${req.user.id}`,
  message: (wait) => `Too many wrong passwords. Please wait ${wait} and try again.`,
});

// ─── Forgot password ────────────────────────────────────────────────────────────────────
// Asking for a code. Per EMAIL: 5 an hour, so nobody can flood someone's inbox. Unknown emails
// count too.
export const forgotPasswordPerAccountLimit = makeLimiter({
  name: 'forgot-account',
  windowMs: HOUR,
  limit: 5,
  keyGenerator: (req) => `email:${req.valid.body.email}`,
  message: (wait) => `You've asked for several codes already. Please check your inbox and spam folder, or wait ${wait}.`,
});

// Per IP: 20 an hour. Google lets us send only 100 emails a day, so one person must not use them up.
// It also stops someone from checking a long list of emails to see which ones have an account.
export const forgotPasswordPerIpLimit = makeIpLimiter({
  name: 'forgot-ip',
  windowMs: HOUR,
  limit: 20,
  connectionLimit: 60,
  message: (wait) => `Too many codes asked for from your network. Please wait ${wait} and try again.`,
});

// Entering a code. Per EMAIL: 10 wrong codes a DAY, however many new codes are asked for. Each code
// already allows only 5 tries; this stops someone from asking for new codes to keep guessing.
export const resetPasswordPerAccountLimit = makeLimiter({
  name: 'reset-account',
  windowMs: 24 * HOUR,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `email:${req.valid.body.email}`,
  message: (wait) => `Too many wrong codes for this account. Please wait ${wait} and try again.`,
});

// Per IP: the same idea as the login limit (one network trying codes on many accounts).
export const resetPasswordPerIpLimit = makeIpLimiter({
  name: 'reset-ip',
  windowMs: 15 * MINUTE,
  limit: 30,
  connectionLimit: 300,
  skipSuccessfulRequests: true,
  message: (wait) => `Too many tries from your network. Please wait ${wait} and try again.`,
});

// ─── Supporter enters an invite code ────────────────────────────────────────────────────
// Per SUPPORTER ACCOUNT (they're logged in, so we know exactly who it is): 10 wrong or
// unusable codes an hour. Codes are 8 random letters, so guessing is hopeless anyway; this just
// makes sure nobody can even try.
export const redeemLimit = makeLimiter({
  name: 'invite-code',
  windowMs: HOUR,
  limit: 10,
  skipSuccessfulRequests: true, // a code that works doesn't count
  keyGenerator: (req) => `user:${req.user.id}`,
  message: (wait) =>
    `Too many codes that didn't work. Please wait ${wait}, then ask the student for a fresh code.`,
});
