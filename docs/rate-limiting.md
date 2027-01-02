# Rate limiting in Study Buddy: a beginner's guide

## 1. The problem

Our login form answers "Invalid email or password" in about a quarter of a second. A script could
try thousands of passwords for one student's email, one after another, until one works. Signup and
the supporter's "enter an invite code" box could be hammered the same way.

**Rate limiting** puts a cap on that: *"you may try at most N times in this much time; after that,
wait."* A real person never notices it. A script gets stopped after a handful of tries.

## 2. The three questions every limit answers

| Question | Example (login) |
|---|---|
| **Who** is counted? (the *key*) | the email being logged into |
| **What** is counted? | only *wrong* passwords |
| **How many, in how long?** (the *limit* and the *window*) | 5 in 15 minutes |

When the count goes over the limit, the server answers **429 Too Many Requests** instead of doing
the work, plus a header `Retry-After: 840` (seconds until you may try again).

## 3. How `express-rate-limit` does it

`express-rate-limit` is the standard rate-limit library for Express. `rateLimit({ ... })` gives
you a **middleware**: a checkpoint you put in a route before the controller.

```
request ─► validate() ─► rate limit ─► controller (checks the password)
                           │
                           └─ over the limit? ─► 429 "Please wait 12 minutes" (controller never runs)
```

For every request it:

1. **Works out the key** with `keyGenerator(req)`. By default that's the caller's IP address. We
   pass our own for login (`email:ravi@gmail.com`) and for invite codes (`user:<supporter id>`).
2. **Adds 1 to that key's counter** in a *store*. The default store is a plain object in the
   server's memory, something like:
   ```js
   { 'email:ravi@gmail.com': { count: 3, resetTime: 10:45 } }
   ```
3. **Compares** the counter with `limit`. Under it → `next()`, the request carries on. Over it →
   our `handler` runs and answers 429.
4. When the **window** (`windowMs`) ends, the counter starts again from 0. This is called a
   *fixed window*: 15-minute blocks, each with a fresh count.

### Counting only failures: `skipSuccessfulRequests`

With `skipSuccessfulRequests: true` the library still adds 1 when the request arrives, then waits
for the answer. If the answer was a success (status below 400), it **takes the 1 back**. So:

- right password → counter unchanged
- wrong password (401) → counter +1

That's why a student who logs in normally can never hit the limit, but a password-guessing script
hits it after 5 wrong guesses. (After the 5th wrong one, even the *right* password has to wait:
the limiter blocks before the password is checked. Otherwise a script could keep guessing.)

### The headers it sends

Every limited response carries the modern standard headers (`standardHeaders: 'draft-8'`):

```
RateLimit-Policy: "login-account"; q=5; w=900          ← the rule: 5 per 900 seconds
RateLimit:        "login-account"; r=2; t=612          ← remaining 2, resets in 612 seconds
Retry-After: 612                                       ← only on a 429
```

Open the browser's DevTools → Network → click a login request → Headers, and you can watch `r=`
go down as you type wrong passwords. (Login has two limits, so each header lists both.)

## 4. Our limits

All in `server/src/middleware/rateLimits.js`; wired up in `routes/auth.routes.js` and
`routes/link.routes.js`.

| Route | Key | Limit | Counts |
|---|---|---|---|
| `POST /api/auth/login` | the email (after it's trimmed + lower-cased) | 5 / 15 min | wrong passwords only |
| `POST /api/auth/login` | IP address | 30 / 15 min | failed logins only |
| `POST /api/auth/signup` | IP address | 10 / hour | every signup that passed validation |
| `POST /api/links/redeem` | the supporter's account id | 10 / hour | codes that didn't work |
| `POST /api/auth/change-password` | the logged-in account id | 5 / 15 min | wrong "current password" tries |
| `POST /api/auth/forgot-password` | the email | 5 / hour | every request (unknown emails too) |
| `POST /api/auth/forgot-password` | IP address | 20 / hour | every request |
| `POST /api/auth/reset-password` | the email | 10 / day | wrong codes only |
| `POST /api/auth/reset-password` | IP address | 30 / 15 min | wrong codes only |

Why these choices:

- **Login by email** is the important one: it protects each account no matter how many phones or
  networks the attacker uses.
- **Login by IP** catches the opposite attack, one password tried on *many* emails, which the
  per-email limit can't see. It's generous because a whole school or mobile network can share one
  IP address.
- **Signup counts "email already exists" too**, so a script can't use signup to find out which
  emails have an account.
- **Invite codes by account:** the supporter is logged in, so we know exactly who they are.
- **Change password by account:** someone holding an unlocked, logged-in phone could otherwise
  use the "current password" box to guess the password.
- **Form mistakes (400) are never counted:** `validate()` runs first and rejects a bad form before
  the limiter sees it.

### The trade-off: lock-outs

If someone knows a student's email, they could type 5 wrong passwords on purpose and lock the
student out for up to 15 minutes. Almost every app accepts this, because it's short and harmless.
(The alternative, no limit, lets them *guess the password*, which is far worse.)

## 5. Where the counters live, and why that's OK

We use the default **memory store**:

- ✅ Fastest possible, nothing to set up.
- ✅ Correct for us, because Render runs **one** copy of our server.
- ⚠️ A restart or deploy **forgets** all counters, so an attacker gets a fresh window. With a
  15-minute window that buys them only a few extra guesses.
- ❌ With **several** servers, each would have its own counters, so an attacker could spread
  guesses across them. Then you'd switch to a shared store (Redis, or MongoDB with
  `rate-limit-mongo`). `rateLimit({ store: ... })` is the only line that changes.

## 6. IP addresses behind proxies (the tricky bit)

The browser never talks to our server directly. A request passes 4 stations, and each one adds the
address it got the request from to the `X-Forwarded-For` header (seen in the live logs, 2027-01-02):

```
phone ─► Vercel ─► Cloudflare ─► Render ─► our Express server

X-Forwarded-For:  49.207.x.x , 3.6.x.x , 172.68.x.x , 10.29.x.x
                  the visitor  Vercel    Cloudflare   inside Render
```

Express reads that header to fill in `req.ip`, counting from the RIGHT, as far as we tell it to:

- It used to be `app.set('trust proxy', 1)`: `req.ip` was Render's own inside address, so the IP limits
  counted everybody together. One person's wrong tries could block other people.
- Now it is **4** (`PROXY_STATIONS` in `server/src/utils/connectionIp.js`): `req.ip` is the visitor.

### Why there is a second, bigger limit

Someone can skip Vercel and call Render directly, and then write any visitor address they like: a new
one for every try, so the first limit never fills up. What they can't fake is the address that really
connected to Render, because Cloudflare adds it. `connectionIp()` reads that one.

So every IP limit in the table is two limits (`makeIpLimiter`):

| | Per visitor | Per connection |
|---|---|---|
| Login, enter a code | 30 / 15 min | 300 / 15 min |
| Signup | 10 / hour | 100 / hour |
| Forgot password | 20 / hour | 60 / hour |

The second one is high because all users of the app arrive through the same few Vercel addresses.

**If the hosting ever changes** (another host, a custom domain on Cloudflare…), look at the header again
and change the numbers in `connectionIp.js`. The limits per email and per account don't use IP addresses
at all, so they work in any case.

## 7. Switching it off (tests only)

`RATE_LIMITS=off` in `server/.env` turns every limit into a no-op. **Only** for a local test server
whose scripts create lots of accounts quickly. Production (Render) must leave it unset or `on`.

## 8. Try it yourself

With your local server running (`npm run dev`), try 6 wrong passwords for one account:

```bash
for i in 1 2 3 4 5 6; do
  curl -s -o /dev/null -w "%{http_code}  " -X POST http://localhost:5000/api/auth/login \
    -H 'content-type: application/json' -d '{"email":"you@example.com","password":"wrong-pass"}'
done
# → 401  401  401  401  401  429
```

Restart the server (save any file with nodemon running) and the counter is back to 0: that's the
memory store in action.
