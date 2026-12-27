# Forgot password: how it works and how to set it up

## How it works

1. On the login page: **Forgot password?** → type your email → **Email me a code**.
2. The server makes a random 6-digit code, saves only a scrambled version (a keyed hash), and hands
   the email to a small **Google Apps Script** in your Google account. The script sends it from that Gmail.
3. You type the code and a new password. You're logged in there and logged out everywhere else.

**Why a script and not "Gmail + app password"?** That way needs the SMTP ports, and Render's free
plan blocks them. The script is called over normal HTTPS, which always works.

## Safety rules

| Rule | Where |
|---|---|
| A code works for 15 minutes, once, with at most 5 tries | `services/passwordReset.service.js` |
| At most 10 emails per account per day (kept in the database) | `services/passwordReset.service.js` |
| 5 codes an hour per email, 20 an hour per network | `middleware/rateLimits.js` |
| 10 wrong codes a day per email | `middleware/rateLimits.js` |
| The script only sends when it gets the right secret | `server/scripts/email-apps-script.gs` |

An email without an account is told so straight away. That does let someone check whether an email uses
Study Buddy, but signup already shows that ("An account with this email already exists"), and the limits
above keep it to a few tries.

Google lets a normal Gmail send to **100 people a day** this way.

## Setup (once, about 10 minutes)

Use a **separate Gmail just for the app**, with 2-Step Verification turned on. If the secret ever
leaks, your personal account isn't affected, and people see the app's address, not yours.

### 1. Make a secret

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Keep the result ready. You need the same value in steps 2 and 4. Never put it in chat or in git.

### 2. Create the script

1. Log in to the app's Gmail, open <https://script.google.com>, click **New project**.
2. Delete what's there and paste everything from `server/scripts/email-apps-script.gs`. Save.
3. Left side: **Project Settings** (gear) → **Script Properties** → **Add script property**:
   name `EMAIL_SECRET`, value = your secret. Save.
4. Back in the **Editor**, pick `givePermission` in the menu next to **Run**, then click **Run**.
   Google asks for permission. It warns that the app isn't verified, because you wrote it yourself:
   **Advanced → Go to … → Allow**. The only permission is to send email as you.

### 3. Deploy it

1. **Deploy → New deployment**, gear icon → **Web app**.
2. **Execute as: Me**. **Who has access: Anyone** (not "Anyone with Google account": our server has no
   Google login. The secret is what keeps strangers out).
3. **Deploy**, then copy the **Web app URL** (it ends in `/exec`).

### 4. Tell the server

In `server/.env`:

```
EMAIL_SCRIPT_URL=https://script.google.com/macros/s/.../exec
EMAIL_SCRIPT_SECRET=your-secret
```

Test it:

```bash
cd server && npm run email:test -- your-own-email@gmail.com
```

Then add the same two variables on **Render** (your service → Environment).

## If it doesn't work

| Message | What to do |
|---|---|
| `wrong secret` | `EMAIL_SECRET` in the script and `EMAIL_SCRIPT_SECRET` on the server aren't the same |
| `the script did not answer with JSON` | Deploy again with "Who has access: Anyone", and check the URL ends in `/exec` |
| `could not send (…)` | Run `givePermission` again and allow it |
| `daily email limit reached` | Wait until Google's daily limit resets |
| Google accepted it, but no email | Look in spam. It's also in the Gmail's Sent folder if it went out |

- **Changed the script's code?** Deploy → **Manage deployments** → edit → Version: **New version**. Otherwise the old code keeps running.
- **Secret leaked?** Change `EMAIL_SECRET` in the script and `EMAIL_SCRIPT_SECRET` on Render and in `server/.env`. To stop all sending at once: Manage deployments → **Archive**.
