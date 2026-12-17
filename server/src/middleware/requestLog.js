// Request logging, kept QUIET on purpose (owner's choice): normal successful calls write nothing.
// A line is written when a request finishes and
//   - something security-related was noted on it (noteSecurity: a failed login, a refused token,
//     a supporter asking for a student they don't follow, a rate-limit block, a password change…), or
//   - it failed (status 4xx / 5xx), so we can see bugs and people poking at the API.
//
// Every request also gets a short id (req.id), sent back as the X-Request-Id header and printed in
// its log lines: "it showed an error at 10:42" → find the line → see what happened.
//
// Privacy (owner's choice): user id + IP + masked email only. Never bodies, cookies or query strings
// (a query string could hold something private one day), never full emails.
import { randomBytes } from 'node:crypto';
import { AUTH_COOKIE_NAME } from '../utils/authCookie.js';
import { logEvent } from '../utils/logger.js';

// Requests that are normal even though they "fail", and would only flood the log.
function isExpectedNoise(req, status) {
  // The app asks "am I logged in?" on every start; a logged-out visitor gets 401 here.
  if (status === 401 && req.method === 'GET' && req.originalUrl.split('?')[0] === '/api/auth/me' && !req.cookies?.[AUTH_COOKIE_NAME]) return true;
  return false;
}

/** Mount FIRST in app.js, so even a body that can't be parsed is logged. */
export function requestLog(req, res, next) {
  req.id = randomBytes(4).toString('hex');
  req.securityEvents = [];
  res.set('X-Request-Id', req.id);
  const startedAt = process.hrtime.bigint();

  res.on('finish', () => {
    const status = res.statusCode;
    const about = {
      method: req.method,
      path: req.originalUrl.split('?')[0], // never the query string
      status,
      ms: Math.round(Number(process.hrtime.bigint() - startedAt) / 1e6),
      user: req.user?.id,
      role: req.user?.role,
      ip: req.ip,
      req: req.id,
    };

    if (req.securityEvents.length > 0) {
      for (const { level, event, fields } of req.securityEvents) logEvent(level, 'security', event, { ...fields, ...about });
      return;
    }
    if (status >= 400 && !isExpectedNoise(req, status)) {
      // The error message our errorHandler sent (our own wording, never a secret), e.g. "Student not found".
      logEvent(status >= 500 ? 'error' : 'warn', 'http', 'request-failed', { ...about, error: res.locals.errorMessage, reason: res.locals.errorCode });
    }
  });

  next();
}

/**
 * Remember a security event for this request; it's printed (with method, path, status, user, IP,
 * request id) when the request finishes. level: 'warn' = refused / suspicious, 'info' = a normal
 * but important account action (login, password change, a new link…).
 */
export function noteSecurity(req, event, fields = {}, level = 'warn') {
  if (Array.isArray(req.securityEvents)) req.securityEvents.push({ level, event, fields });
  else logEvent(level, 'security', event, fields); // not inside a request (shouldn't happen)
}
