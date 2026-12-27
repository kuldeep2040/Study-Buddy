// Sending email. The only file that knows HOW: through a small Google Apps Script that lives in the
// owner's Google account and sends from that Gmail (scripts/email-apps-script.gs).
// Why not plain SMTP (Gmail + app password)? Render's free plan blocks the SMTP ports. The script is
// called over normal HTTPS, which is never blocked. Guide: docs/forgot-password.md
import { env, emailEnabled } from '../config/env.js';
import { logEvent } from '../utils/logger.js';

const EMAIL_TIMEOUT_MS = 25000; // usually 1–3 s, but Apps Script can be slow to wake up

/**
 * Sends one email. Returns true if Google accepted it, false otherwise. Never throws, and never
 * logs the address, the text or the secret.
 */
export async function sendEmail({ to, subject, text, html }) {
  if (!emailEnabled) return false;
  try {
    // Apps Script answers a POST with a redirect to the result; fetch follows it by itself.
    const response = await fetch(env.EMAIL_SCRIPT_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret: env.EMAIL_SCRIPT_SECRET, to, subject, text, html }),
      signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
    });
    // Not JSON = a Google page (login or error): usually the script isn't deployed for "Anyone".
    const data = await response.json().catch(() => ({ error: 'the script did not answer with JSON' }));
    if (response.ok && data.ok === true) return true;
    logEvent('error', 'email', 'send-failed', { status: response.status, error: data.error });
  } catch (error) {
    logEvent('error', 'email', 'send-failed', { error: error.name === 'TimeoutError' ? 'timed out' : error.message });
  }
  return false;
}
