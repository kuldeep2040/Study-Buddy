// Business logic for accounts: creating users and checking passwords.
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Settings } from '../models/Settings.js';
import { PasswordReset } from '../models/PasswordReset.js';
import { PushSubscription } from '../models/PushSubscription.js';
import { AppError } from '../utils/AppError.js';
import { createAuthToken } from '../utils/authCookie.js';

// "Cost factor": how much work hashing takes. 12 ≈ a quarter-second — slow for attackers, fine for us.
const BCRYPT_ROUNDS = 12;

// A real bcrypt hash of a random string. Used when the email doesn't exist, so login takes the
// same time either way and attackers can't discover which emails are registered by timing it.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password-just-for-timing', BCRYPT_ROUNDS);

export async function signup({ name, email, password, role }) {
  if (await User.exists({ email })) {
    throw new AppError(409, 'An account with this email already exists. Try logging in.');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({ name, email, passwordHash, role });

  // Students get their own settings (default subjects). Supporters don't need any.
  if (role === 'student') {
    try {
      await Settings.create({ userId: user._id });
    } catch (error) {
      // Don't leave a half-created account behind.
      await User.deleteOne({ _id: user._id });
      throw error;
    }
  }

  return { user: user.toJSON(), token: createAuthToken(user._id, user.tokenVersion) };
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');

  const passwordOk = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);

  if (!user || !passwordOk) {
    // Same message for "no such email" and "wrong password" — don't reveal which one.
    throw new AppError(401, 'Invalid email or password');
  }

  return { user: user.toJSON(), token: createAuthToken(user._id, user.tokenVersion) };
}

/**
 * Saves a new password and logs out every device (used by change password AND forgot password):
 *   1. save the new hash and add 1 to tokenVersion → every older login token stops working,
 *   2. remove the devices' push notifications (a logged-out phone must not keep getting this
 *      account's boosts / reminders). `keepPushEndpoint` = this device's, which stays,
 *   3. forget any "forgot password" code that is still waiting.
 * The caller must already have checked that this person may do it. Returns the updated user.
 */
export async function saveNewPassword(user, newPassword, { keepPushEndpoint } = {}) {
  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  // Only if nobody changed it in the meantime (same tokenVersion as we just read).
  const updated = await User.findOneAndUpdate(
    { _id: user._id, tokenVersion: user.tokenVersion },
    { $set: { passwordHash, passwordChangedAt: new Date() }, $inc: { tokenVersion: 1 } },
    { returnDocument: 'after' },
  );
  if (!updated) {
    throw new AppError(409, 'Your password was just changed on another device. Please log in again.');
  }

  await PushSubscription.deleteMany({
    userId: user._id,
    ...(keepPushEndpoint ? { endpoint: { $ne: keepPushEndpoint } } : {}),
  });
  await PasswordReset.updateOne({ userId: user._id }, { $set: { codeHash: null } });
  return updated;
}

/**
 * Change the password of a logged-in user (student or supporter). Asks for the current password
 * first: a borrowed, unlocked phone shouldn't be enough. Every OTHER device is logged out; the
 * fresh token returned here keeps THIS device logged in.
 */
export async function changePassword(userId, { currentPassword, newPassword, keepPushEndpoint }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new AppError(401, 'Please log in again');
  }

  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    const message = 'Your current password is not right';
    // 400 (not 401): 401 would make the app think the user is logged out.
    throw new AppError(400, message, [{ field: 'currentPassword', message }]);
  }

  const updated = await saveNewPassword(user, newPassword, { keepPushEndpoint });
  return { user: updated.toJSON(), token: createAuthToken(updated._id, updated.tokenVersion) };
}
