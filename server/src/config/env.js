// Loads server/.env into process.env, then VALIDATES every variable with zod.
// If anything is missing or malformed, the server refuses to start and says which variable is wrong.
// (On Render there is no .env file — variables are set in the dashboard, and this check still runs.)
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

// An empty value ("KEY=") means "not set" — handy for optional variables.
const optional = (schema) => z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),

  MONGODB_URI: z
    .string({ error: 'is required (MongoDB Atlas connection string)' })
    .startsWith('mongodb', { error: 'must start with mongodb:// or mongodb+srv://' }),

  JWT_SECRET: z
    .string({ error: 'is required' })
    .min(32, { error: 'must be at least 32 characters long (use the generator command in .env.example)' }),
  JWT_EXPIRES_IN: z.string().default('7d'),

  CLIENT_URL: z.url({ error: 'must be a full URL like http://localhost:5173' }),

  TELEGRAM_BOT_TOKEN: z.string({ error: 'is required (from @BotFather)' }).min(20, { error: 'looks too short' }),
  // Used to build the "Connect Telegram" deep link: https://t.me/<username>?start=<code>
  TELEGRAM_BOT_USERNAME: z
    .string({ error: 'is required (your bot username, without @)' })
    .regex(/^[A-Za-z0-9_]{5,32}$/, { error: 'must be the bot username without @' }),
  // Telegram sends this back in a header on every webhook call, so we know it's really Telegram.
  TELEGRAM_WEBHOOK_SECRET: z
    .string({ error: 'is required (a long random string)' })
    .regex(/^[A-Za-z0-9_-]{16,256}$/, { error: 'must be 16–256 letters, numbers, _ or -' }),

  CRON_SECRET: z.string({ error: 'is required' }).min(16, { error: 'must be at least 16 characters long' }),
  AUTO_STOP_HOURS: z.coerce.number().positive().max(24).default(4),
  // The Pomodoro ticker (jobs/pomodoroTicker.js). 'off' for a local server that shares the
  // production database, or for tests, so only ONE server works on real sessions.
  POMODORO_TICKER: z.enum(['on', 'off'], { error: "POMODORO_TICKER must be 'on' or 'off'" }).default('on'),
  // Rate limits on login / signup / invite codes (middleware/rateLimits.js). Keep 'on' everywhere
  // real people log in. 'off' only for a local TEST server whose scripts create many accounts.
  RATE_LIMITS: z.enum(['on', 'off'], { error: "RATE_LIMITS must be 'on' or 'off'" }).default('on'),

  // Web Push "VAPID" keys (see docs/push-notifications.md). OPTIONAL: without them, push
  // notifications are simply switched off and everything else works. Base64url text.
  // Generate once with:  npx web-push generate-vapid-keys
  VAPID_PUBLIC_KEY: optional(
    z.string().regex(/^[A-Za-z0-9_-]{80,100}$/, { error: 'does not look like a VAPID public key (use npx web-push generate-vapid-keys)' }),
  ),
  VAPID_PRIVATE_KEY: optional(
    z.string().regex(/^[A-Za-z0-9_-]{40,50}$/, { error: 'does not look like a VAPID private key (use npx web-push generate-vapid-keys)' }),
  ),

  // Email for "Forgot password?" (docs/forgot-password.md): our Google Apps Script's web address and
  // the secret it expects. OPTIONAL: without them the app says password reset isn't available.
  EMAIL_SCRIPT_URL: optional(
    z.string().regex(/^https:\/\/script\.google\.com\/\S+\/exec$/, { error: 'must be the web app URL: https://script.google.com/macros/s/…/exec' }),
  ),
  EMAIL_SCRIPT_SECRET: optional(z.string().min(32, { error: 'must be at least 32 characters long' })),
})
  // The two keys are a PAIR: one without the other would be a mistake, so we refuse to start.
  .refine((vars) => Boolean(vars.VAPID_PUBLIC_KEY) === Boolean(vars.VAPID_PRIVATE_KEY), {
    path: ['VAPID_PRIVATE_KEY'],
    error: 'and VAPID_PUBLIC_KEY must be set together (or both left out to turn push off)',
  })
  .refine((vars) => Boolean(vars.EMAIL_SCRIPT_URL) === Boolean(vars.EMAIL_SCRIPT_SECRET), {
    path: ['EMAIL_SCRIPT_SECRET'],
    error: 'and EMAIL_SCRIPT_URL must be set together (or both left out to turn email off)',
  });

const result = envSchema.safeParse(process.env);

if (!result.success) {
  // Print WHICH variables are wrong and why — but never their values (they may be secrets).
  console.error('❌ Invalid or missing environment variables in server/.env:');
  for (const issue of result.error.issues) {
    console.error(`   • ${issue.path.join('.')} ${issue.message}`);
  }
  console.error('   See server/.env.example for descriptions.');
  process.exit(1);
}

export const env = result.data;
export const isProduction = env.NODE_ENV === 'production';
/** True when both VAPID keys are set, i.e. we can send push notifications. */
export const pushEnabled = Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);
/** True when the email script is set up, i.e. "Forgot password?" can work. */
export const emailEnabled = Boolean(env.EMAIL_SCRIPT_URL && env.EMAIL_SCRIPT_SECRET);
