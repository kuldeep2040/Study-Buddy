// One small logger for the whole server: one line per event, easy to search in Render's logs.
//
//   [security] login-failed email=ra***@gmail.com method=POST path=/api/auth/login status=401 ms=212 ip=1.2.3.4 req=9f3a1c2b
//
// Safety rules built in (so a mistake elsewhere can't leak anything):
//   - fields whose NAME looks secret (password, token, cookie, secret, invite/connect code…) are
//     printed as [hidden], whatever is passed in,
//   - every value is cut to 200 characters and has line breaks removed, so nobody can fake extra
//     log lines by putting "\n[security] …" into a field,
//   - emails are only ever logged masked (maskEmail), never in full.
// No library: plain console.info / warn / error, which Render collects.

const SENSITIVE_FIELD = /pass|token|cookie|secret|authoriz|^code$|invitecode|connectcode|hash/i;
const MAX_VALUE_LENGTH = 200;

/** "ravi.kumar@gmail.com" → "ra***@gmail.com". Enough to recognise an account, not to read it. */
export function maskEmail(email) {
  if (typeof email !== 'string' || !email.includes('@')) return undefined;
  const [local, domain] = email.split('@');
  return `${local.slice(0, Math.min(2, Math.max(1, local.length - 1)))}***@${domain}`;
}

function cleanValue(value) {
  if (value instanceof Date) return value.toISOString();
  const text = typeof value === 'string' ? value : String(value);
  // Control characters (incl. \r \n) become a space: one event = one line, always.
  // eslint-disable-next-line no-control-regex
  const oneLine = text.replace(/[\u0000-\u001f\u007f]+/g, ' ');
  const short = oneLine.length > MAX_VALUE_LENGTH ? `${oneLine.slice(0, MAX_VALUE_LENGTH)}…` : oneLine;
  // Values with spaces or quotes get quotes, so "key=value" pairs stay easy to read.
  return /[\s"=]/.test(short) ? JSON.stringify(short) : short;
}

/** { a: 1, b: undefined, password: 'x' } → ' a=1 password=[hidden]' (empty values are skipped) */
export function formatFields(fields = {}) {
  let out = '';
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null || value === '') continue;
    out += ` ${key}=${SENSITIVE_FIELD.test(key) ? '[hidden]' : cleanValue(value)}`;
  }
  return out;
}

const WRITERS = { info: console.info, warn: console.warn, error: console.error };

/**
 * logEvent('warn', 'security', 'login-failed', { email: maskEmail(email) })
 * level: 'info' (normal but worth knowing) | 'warn' (refused / suspicious) | 'error' (something broke)
 */
export function logEvent(level, tag, event, fields) {
  const write = WRITERS[level] ?? console.info;
  write(`[${tag}] ${event}${formatFields(fields)}`);
}
