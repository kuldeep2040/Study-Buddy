// zod schemas = the exact shape we accept for auth requests, with friendly error messages.
import { z } from 'zod';
import { ROLES } from '../models/User.js';

// Trim + lowercase FIRST, then check it's an email (so " Ravi@Gmail.com " is accepted as ravi@gmail.com).
const email = z
  .string({ error: 'Please enter your email' })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Please enter a valid email address' }).max(254));

// The rules for a NEW password (signup, change password and forgot password share them).
const newPassword = z
  .string({ error: 'Please enter a password' })
  .min(8, { error: 'Password must be at least 8 characters' })
  // bcrypt only looks at the first 72 BYTES of a password (anything after is silently ignored).
  // English letters are 1 byte each, but Hindi or accented letters take 2–3, so count bytes.
  .refine((password) => new TextEncoder().encode(password).length <= 72, {
    error: 'Password is too long: use at most 72 letters (fewer if it has Hindi or accented letters)',
  });

export const signupSchema = z.object({
  name: z
    .string({ error: 'Please enter your name' })
    .trim()
    .min(1, { error: 'Please enter your name' })
    .max(50, { error: 'Name must be at most 50 characters' }),
  email,
  password: newPassword,
  role: z.enum(ROLES, { error: 'Please choose whether you are a student or a supporter' }),
});

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Please enter your password' }).min(1, { error: 'Please enter your password' }),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  email,
  code: z
    .string({ error: 'Please enter the code from the email' })
    .trim()
    .regex(/^\d{6}$/, { error: 'The code is the 6 digits from the email' }),
  newPassword,
});

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ error: 'Please enter your current password' })
      .min(1, { error: 'Please enter your current password' })
      .max(200),
    newPassword,
    // This device's push address (if notifications are on here), so it isn't removed.
    keepPushEndpoint: z.string().url().max(1024).optional(),
  })
  .refine((body) => body.newPassword !== body.currentPassword, {
    path: ['newPassword'],
    error: 'Choose a new password that is different from your current one',
  });
