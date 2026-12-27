// "Forgot password": email a 6-digit code, then swap a correct code for a new password.
//
// Why 6 digits are safe enough: a code lives 15 minutes, allows 5 tries and works once, and the
// rate limits (middleware/rateLimits.js) cap the tries per account per day on top of that.
import { createHmac, randomInt } from 'node:crypto';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { PasswordReset } from '../models/PasswordReset.js';
import { AppError } from '../utils/AppError.js';
import { createAuthToken } from '../utils/authCookie.js';
import { safeEqual } from '../utils/safeCompare.js';
import { toIstDateString } from '../utils/time.js';
import { saveNewPassword } from './auth.service.js';
import { sendEmail } from './email.service.js';

const CODE_MINUTES = 15;
const MAX_ATTEMPTS = 5;
const MAX_EMAILS_PER_DAY = 10; // per account; Google lets us send 100 a day in total
const DAY_MS = 24 * 60 * 60 * 1000;

// A plain hash of a 6-digit code could be reversed by trying all 1,000,000 codes. An HMAC also
// needs our secret key, so someone who only reads the database learns nothing.
function hashCode(userId, code) {
  return createHmac('sha256', env.JWT_SECRET).update(`password-reset:${userId}:${code}`).digest('hex');
}

/** Saves a new code (replacing the old one). False = this account had its emails for today. */
async function saveCode(userId, code) {
  const now = Date.now();
  const today = toIstDateString(new Date(now));
  const fresh = {
    codeHash: hashCode(userId, code),
    attempts: 0,
    expiresAt: new Date(now + CODE_MINUTES * 60 * 1000),
    removeAt: new Date(now + DAY_MS),
  };

  // Already asked today, and still under the limit → count one more.
  const countOneMore = async () => {
    const result = await PasswordReset.updateOne(
      { userId, sentDay: today, sentCount: { $lt: MAX_EMAILS_PER_DAY } },
      { $set: fresh, $inc: { sentCount: 1 } },
    );
    return result.matchedCount === 1;
  };
  if (await countOneMore()) return true;

  try {
    // First code today → start counting at 1.
    await PasswordReset.updateOne(
      { userId, sentDay: { $ne: today } },
      { $set: { ...fresh, sentDay: today, sentCount: 1 } },
      { upsert: true },
    );
    return true;
  } catch (error) {
    if (error.code !== 11000) throw error;
    // "Duplicate key": there IS a document for today. Either the limit is reached, or another
    // request made it a moment ago (a double tap): one more look tells which.
    return countOneMore();
  }
}

/**
 * Creates a code and emails it. Throws a friendly error if that didn't happen, so the app only says
 * "we've sent a code" when it's true.
 * An unknown email is told so (owner's choice): signup already says when an email has an account, so
 * hiding it here would only confuse people. The rate limits stop anyone checking lots of emails.
 */
export async function sendResetCode(email) {
  const user = await User.findOne({ email });
  if (!user) {
    const message = "We can't find an account with this email. Check the spelling, or create an account.";
    throw new AppError(404, message, [{ field: 'email', message }]);
  }

  const code = String(randomInt(1_000_000)).padStart(6, '0');
  if (!(await saveCode(user._id, code))) {
    throw new AppError(429, "You've asked for too many codes today. Please use the newest one, or try again tomorrow.");
  }

  // No name in the email on purpose: names are typed by whoever signed up, so a stranger could use
  // one to put their own text into an email that comes from us.
  const lines = [
    `It works for ${CODE_MINUTES} minutes. If you asked more than once, only the newest code works.`,
    "Didn't ask for this? You can ignore this email. Your password stays the same. Never share this code with anyone.",
  ];
  const sent = await sendEmail({
    to: user.email,
    subject: 'Your Study Buddy password code',
    text: `Your code to set a new Study Buddy password: ${code}\n\n${lines.join('\n\n')}`,
    html: `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;max-width:480px">
<p>Your code to set a new Study Buddy password:</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:6px;margin:16px 0">${code}</p>
${lines.map((line) => `<p>${line}</p>`).join('\n')}
</div>`,
  });
  if (!sent) {
    throw new AppError(502, "We couldn't send the email right now. Please try again in a few minutes.");
  }
}

/** Correct code → new password, every device logged out, and a fresh login for this one. */
export async function resetPassword({ email, code, newPassword }) {
  const user = await User.findOne({ email }).select('+passwordHash');

  // Count the try FIRST, in one database step, so many guesses sent at the same moment can't get
  // past the limit. (No such user → userId null → simply nothing found.)
  const reset = await PasswordReset.findOneAndUpdate(
    { userId: user?._id ?? null, codeHash: { $ne: null }, expiresAt: { $gt: new Date() }, attempts: { $lt: MAX_ATTEMPTS } },
    { $inc: { attempts: 1 } },
  );

  // Clearing it = using it up. Only one request can clear it, so a code works once.
  const codeOk =
    reset &&
    safeEqual(hashCode(user._id, code), reset.codeHash) &&
    (await PasswordReset.updateOne({ _id: reset._id, codeHash: reset.codeHash }, { $set: { codeHash: null } })).modifiedCount === 1;

  if (!codeOk) {
    // One message for wrong, expired, used up and "no such account": don't reveal which.
    const message = "This code isn't right or has expired. Check your newest email, or ask for a new code.";
    throw new AppError(400, message, [{ field: 'code', message }]);
  }

  const updated = await saveNewPassword(user, newPassword);
  return { user: updated.toJSON(), token: createAuthToken(updated._id, updated.tokenVersion) };
}
