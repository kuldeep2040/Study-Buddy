# Push notifications in Study Buddy: a beginner's guide

This guide explains how Study Buddy sends notifications to a phone **even when the app is closed**.
It is written step by step, in the same order the feature was built.

> **Status:** Steps 1–5 are done (keys; saving devices + sending on the server; the phone side; boost + auto-stop; Pomodoro round/break). Step 6 = deploy + phone test.

---

## The big picture (the post office 📮)

| Postal system | Web Push |
|---|---|
| Post office | Google's push service (Android/Chrome), Apple's (iPhone/Safari), Mozilla's (Firefox) |
| A P.O. Box number | The device's **push subscription** (a long URL + 2 small encryption keys) |
| The sender | Our Render server (`server/src/services/push.service.js`) |
| The official stamp | **VAPID keys**: prove the letter really comes from Study Buddy |
| A sealed envelope | Encryption: the post office can't read the letter |
| Someone at home who opens the letter | The **service worker**: a tiny part of our app that the phone can wake up even when the app is closed |

```
 ① Rahul taps "Turn on notifications" → Allow
      phone ──asks──▶ Google/Apple: "a P.O. Box for Study Buddy, please"
      phone ◀──────── "https://fcm.googleapis.com/…/abc123"   (the subscription)
      phone ──POST /api/push/subscribe──▶ our server ──▶ MongoDB (pushSubscriptions)

 ② Didi sends a boost
      our server: seal (encrypt) + stamp (VAPID) the message
      our server ──POST https://fcm.googleapis.com/…/abc123──▶ Google/Apple

 ③ Google/Apple → the phone (they keep ONE connection open to every phone, for all apps)

 ④ The phone wakes our service worker → it shows "💪 Didi: Keep going!" → tap → app opens
```

**No new hosting and no cost.** Google/Apple's push services are free and built into every phone.
We only added one server library: [`web-push`](https://github.com/web-push-libs/web-push).

---

## Step 1: The keys (VAPID) 🔑

### What is VAPID?
VAPID ("Voluntary Application Server Identification") is how a push service knows **who** is sending.
It's a **key pair**, like a lock and its key:

| Key | Who has it | Secret? |
|---|---|---|
| **Public key** | Our server, and every browser that subscribes | No. Browsers *must* see it. |
| **Private key** | Only our server | **Yes.** Never in code, git or logs. |

How they work together:
1. When Rahul subscribes, the browser gives Google/Apple our **public** key: *"only accept messages for this box that are signed by the owner of this public key."*
2. When we send, `web-push` **signs** the message with our **private** key.
3. Google/Apple check the signature against the public key. If it matches they deliver it, otherwise they reject it.

So even if someone steals a subscription URL from our database, they **can't** send to it without our private key.

### What we did
| What | Where |
|---|---|
| Installed the library | `server/package.json`: `web-push` |
| Generated the pair once | `npx web-push generate-vapid-keys` (we did it with a small script, written straight into `server/.env` so the private key was never printed) |
| Stored them as env variables | `server/.env` (local, git-ignored) and Render → Environment (production) |
| Validated them at startup | `server/src/config/env.js`: both optional, but **both or neither**; an empty value counts as "not set" |
| A flag the code can check | `pushEnabled` in `env.js`: `true` only when both keys exist |
| Documented them | `server/.env.example` |

### Why optional?
Without the keys, push notifications simply switch off and **everything else keeps working**.
That's handy for a fresh dev machine or a test server.

### Things to remember
- **Never change the keys casually.** Every existing subscription was made with the old public key, so all devices would have to turn notifications on again.
- **Same keys everywhere.** Local and Render can have different keys, but then a phone subscribed on one won't receive pushes from the other. Simplest: use the same pair in both.
- The VAPID "subject" (a contact URL that push services may use if something goes wrong) must be `https:` or `mailto:`. In production it's our app's URL (`CLIENT_URL`). Locally `CLIENT_URL` is `http://localhost…`, so we use a placeholder `https://study-buddy.invalid`: Chrome and Firefox don't check it, and Apple (which does) can only be tested on the deployed app anyway.

---

## Step 2: Saving devices and sending, on the server 📬

### The pieces
| File | Job |
|---|---|
| `server/src/models/PushSubscription.js` | One document **per device**: `userId`, `endpoint` (the P.O. Box URL), `keys` (`p256dh`, `auth`), `userAgent`, `lastSuccessAt` |
| `server/src/utils/pushEndpoint.js` | `isAllowedPushEndpoint(url)`: **only real push services** are accepted (see "SSRF" below) |
| `server/src/validators/push.schemas.js` | zod: the shape of a subscription from the browser |
| `server/src/services/push.service.js` | `getPushConfig()`, `saveSubscription()`, `removeSubscription()`, **`sendPushToUser(userId, message)`** |
| `server/src/routes/push.routes.js` + `controllers/push.controller.js` | The API below |

### The API (students only)
| Method | Path | What it does |
|---|---|---|
| GET | `/api/push/config` | `{ enabled, publicKey }`: is push on, and the **public** VAPID key the browser needs to subscribe |
| POST | `/api/push/subscribe` | `{ subscription }` → saves this device for the logged-in user → 201 `{ devices }` |
| POST | `/api/push/unsubscribe` | `{ endpoint }` → removes this device (only if it's yours) |
| POST | `/api/push/test` | Sends "🔔 Notifications are working!" to all your devices |

### What a subscription looks like
The browser hands us this (from `pushManager.subscribe()`, see Step 3):
```json
{
  "endpoint": "https://fcm.googleapis.com/fcm/send/dXk3…:APA91b…",
  "expirationTime": null,
  "keys": { "p256dh": "BOr8…(87 chars)", "auth": "x2Kp…(22 chars)" }
}
```
- **endpoint**: the device's address at Google/Apple/Mozilla/Microsoft.
- **p256dh**: the device's public encryption key. `web-push` encrypts each message with it, so **only that device** can read it. Google/Apple only see scrambled bytes.
- **auth**: a small extra secret mixed into the encryption.

### 🔒 Security rules built in
1. **SSRF protection.** To send, *our server* makes an HTTPS request to `endpoint`. If we accepted any URL, an attacker could subscribe with `https://169.254.169.254/…` (a cloud server's private metadata address) or any other site and make our server call it. So `isAllowedPushEndpoint` accepts only `https://` on the normal port, no `user:pass@`, and only these hosts: `fcm.googleapis.com`, `updates.push.services.mozilla.com`, `web.push.apple.com` / `*.push.apple.com`, `*.notify.windows.com`. Look-alikes such as `fcm.googleapis.com.evil.com` are rejected (tested).
2. **Ownership.** The device is always saved for `req.user.id` (from the login cookie). A `userId` in the request body is ignored. You can only remove *your own* devices.
3. **Shared browser.** `endpoint` is unique. If Riya logs in on Rahul's laptop and turns notifications on, that address **moves** to Riya, so Rahul's notifications stop going there.
4. **Private key never leaves the server.** `/push/config` returns only the public key.
5. **No device details in logs.** Errors log only the HTTP status and a short reason.
6. **Max 10 devices per user.** The oldest are dropped.

### How sending works (`sendPushToUser`)
```
sendPushToUser(userId, { title, body, tag, kind }, { ttlSeconds, urgency })
  1. find all of the user's devices
  2. for each: web-push encrypts the JSON with the device keys, signs with VAPID, POSTs it
  3. 201 → ok (lastSuccessAt saved)
     404/410 → "this address is gone forever" → delete the device
     anything else → log + count as failed (keep the device, maybe a temporary problem)
  4. never throws: callers run it in the background
```
- **tag**: a new notification with the same tag *replaces* the old one (no pile-up of "break over" alerts).
- **kind**: tells our service worker what it is (`boost`, `timer`, `test`…).
- **TTL**: how long Google/Apple keep trying if the phone is offline (default 24h; a "break over" alert will use minutes).
- **urgency**: `high` asks the phone to deliver right away even in battery-saver mode (for timer alerts).

### How it was tested (42 checks)
`setDeliverForTests()` swaps the real network call for a fake one, but the fake still calls `web-push`'s `generateRequestDetails()`. So the test checks the **real** request: the `Authorization: vapid …` header with our public key, the `aes128gcm` encrypted body (the text "Keep going" is *not* readable in it), TTL and urgency. Plus: 404/410 deletes the device, 500 keeps it, nothing ever throws, and all the SSRF and ownership cases above.

---

## Step 3: The phone side 📱

### The pieces
| File | Job |
|---|---|
| `client/public/push-sw.js` | Runs **inside the service worker**. Shows the notification when a push arrives, opens the app when you tap it. |
| `client/vite.config.js` | `workbox.importScripts: ['push-sw.js']` adds that file to the service worker the PWA plugin generates (`sw.js`). |
| `client/src/utils/push.js` | Browser logic: can this device do push? Ask permission, subscribe, send the address to the server, unsubscribe. |
| `client/src/hooks/usePushNotifications.js` | The card's state: on / off / blocked / "install first" … |
| `client/src/components/settings/NotificationSettings.jsx` | Settings → **Notifications**: Turn on (no Turn off: phone/browser settings), "Show boost messages on the lock screen". |
| `client/src/context/AuthProvider.jsx` | On login/app start: re-sync this device. On logout: remove it. |
| `client/src/utils/pushAccount.js` | Login-related push: switch off at logout / expired login, and back on when the same student logs in again (only if it was on before). |
| `server` `Settings.pushShowText` | The lock-screen switch (default **on**). Used in Step 4 for boosts. |

### What is a service worker, again?
A small script the browser keeps **for our site**, separate from the page. It can run when **no tab is open**: when a push arrives, the browser wakes it up, it runs our `push` listener for a moment, and goes back to sleep. That's the only way a website can show a notification while closed.

### Turning it on, step by step (`turnOnPush`)
```
tap "Turn on notifications"
  1. GET /api/push/config            → { enabled, publicKey }
  2. Notification.requestPermission() → the browser's "Allow notifications?" (needs a tap!)
  3. wait for the service worker
  4. pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey })
        → the browser asks Google/Apple/Mozilla for an address for this device
  5. POST /api/push/subscribe { subscription }   → saved on the server (Step 2)
```
- **`userVisibleOnly: true`** is a promise: "every push will show a notification". Browsers refuse silent background pushes (they could be used for tracking).
- If the device was signed up with an **old public key** (the server's keys changed), that address is useless, so we unsubscribe and subscribe again.

### When a push arrives (`push-sw.js`)
1. Read the JSON `{ title, body, tag, kind }` (if it isn't JSON, show the plain text).
2. **Is the app open on screen?** Then the app shows its own alert (toast, chime), so we **don't** pop a second notification. We send the app a message `{ type: 'push', kind }` instead.
3. Two exceptions, always shown: a **test** push (the point is to see it), and anything that came through **Apple** (Safari takes away a site's notification permission if a push arrives and nothing is shown).
4. `tag` = same tag replaces the old notification; `renotify: true` = still buzz again.

**Tap on a notification** → focus the open app (or open it) on a fixed page: `/settings` for the test, `/` for everything else. We never open a URL that came inside a message.

### Keeping the server's copy right
- **App start (logged-in student):** `syncPushSubscription()` re-sends this device's current address. It fixes: the browser renewed the address, the server's keys changed, or the server deleted it. It never asks for permission.
- **`pushsubscriptionchange`:** the rare event when the browser itself replaces the address (mostly Firefox). The service worker sends the new one straight to the server.
- **Logout:** first remove the device (server *and* browser), *then* log out. Otherwise the next person who logs in on this browser would get our notifications. (Waits at most 5 s, so logout can't hang.)
- **Logging back in:** if notifications were on when the app switched them off (logout, the 7-day login expired, a supporter logged in here), the app leaves a small note in `localStorage`. When the **same** student logs in again and the browser still allows notifications, they are switched back on without asking. Off before → stays off. A different person → stays off.
- **More fixes (2027-01-02):** see "Why notifications went off by themselves" at the end.

### iPhone / iPad 🍎
Push works only in the **installed** app (Safari → Share → **Add to Home Screen**), on **iOS 16.4+**, on the real **https** site. In Safari's normal tab the card shows these install steps instead of the button.

### 🧪 Test it on your laptop
The service worker **does not exist in `npm run dev`** (the card says "Needs the built app"). Use the production build:
```bash
# terminal 1 (your normal server, with VAPID keys in server/.env)
cd server && npm run dev
# terminal 2
cd client && npm run build && npm run preview      # → http://localhost:4173  (/api still goes to :5000)
```
1. Open **http://localhost:4173** in Chrome, log in as a **student**, go to **Settings → Notifications**.
2. **Turn on notifications** → click **Allow**. The first time can take a few seconds.
3. ~~Send a test~~ (button removed on the owner's request, 2026-12-11: a real boost or Pomodoro alert proves it works). macOS: if nothing ever appears, check System Settings → Notifications → your browser is allowed.
4. The real "app closed" test comes in **Step 4**: you close the tab, Didi sends a boost from a second browser, and the notification still appears.
5. Try **Turn off**, then **Log out** while on: the device disappears from `pushsubscriptions` in MongoDB.

`localhost` counts as a secure site, so this is **real** push through Google, the same as production.

**Using Brave?** Brave switches off Google's push service by default (privacy), so "Turn on" fails with `AbortError: Registration failed - push service error`. Fix: `brave://settings/privacy` → turn on **"Use Google services for push messaging"** → restart Brave. The app now shows exactly this hint instead of "Something went wrong". Your **users** on Brave need the same switch; Chrome, Edge, Firefox and Safari work as they are.
If you change code, run `npm run build` again. The page updates itself on the next load (`registerType: 'autoUpdate'`).

### How it was tested (29 checks, headless Chrome; at that time the card still had a "Send a test" button)
Against the production build (`vite preview`): the service worker loads `push-sw.js`, turn on gives a real Google (`fcm.googleapis.com`) address that the server saved, **Send a test** really arrived through Google, simulated pushes (DevTools' "push" button) are hidden while the app is on screen but shown when the tab is hidden, same tag replaces, plain-text payloads still show, the lock-screen switch saves (and rejects non-true/false), Turn off and Logout remove the device on both sides, and an app start puts back a device the server lost. Also checked: `npm run dev` shows "Needs the built app".

---

## Step 4: Boost and auto-stop notifications 💪⏹️

### Two layers, like Telegram
| File | Job |
|---|---|
| `server/src/services/push.service.js` (Step 2) | **How** to deliver: encrypt, sign, send, clean up dead devices. |
| `server/src/services/studentPush.service.js` (new) | **What** to say: the texts for each event. Like `telegram.service.js` does for supporters. |

### 💪 Boost
`createBoost()` (used by the app **and** the Telegram bot) saves the boost, then calls `pushBoostReceived()` **in the background**. Didi gets "Sent!" immediately, whatever Google/Apple are doing.

| "Show boost messages on the lock screen" | Notification |
|---|---|
| **On** (default) | **💪 Boost from Didi** · Keep going! 💪 |
| **Off** | **💪 You got a boost** · Open Study Buddy to read it. (no name, no text) |

- `tag: 'boost'`: a second boost replaces the first notification (the app lists them all).
- TTL 1 day: if the phone is off, it still arrives later today.
- Over the daily limit (429) → no boost, so no push.

### ⏹️ Auto-stop
"**⏹️ Session stopped**", with the reason:
- 4h rule: "Your Physics session stopped after 4 hours of study. Great effort! Take a break, then start a new one 💪"
- Long pause: "Your Chemistry session ended because it was paused for over an hour. You studied 1h 👍"

Sent from both places that auto-stop a session:
1. **The cron job** (`autoStopExpiredSessions`), next to the Telegram message.
2. **The lazy check** (`getActiveSessionDoc`). This runs whenever *anyone* reads the session, including **Didi's screen** (her overview checks it). So Rahul may not be looking: that's why he gets a push.

`closeSession()` only lets **one** caller close a session (`status: 'active'` filter), so two reads at the same moment give **one** notification (tested).

**No push when Rahul presses Stop himself**, even after 4h: he's looking at the app, which shows the summary.

### The app and the push work together
- **App open on screen:** the service worker doesn't show a notification; it tells the app "a boost arrived", and the app fetches boosts **at once** (toast in ~1 s instead of waiting up to 20 s for the next check).
- **Tab hidden:** before, the app showed its own browser notification for a new boost. With push on for this device, it now skips that (`isPushOnHere()`), so you don't get two. Without push it still does, and it also respects the lock-screen switch now.

### 🧪 Test it on your laptop (2 browsers)
```bash
cd client && npm run build && npm run preview    # http://localhost:4173, your server on :5000
```
1. **Brave (student Rahul):** log in → Settings → Notifications → on (already done).
2. **Chrome or a private window (supporter Didi):** log in as a supporter linked to Rahul → open Rahul → **Send a boost**.
3. Try it three ways in Brave:
   - **Home open on screen** → the boost toast appears within ~1 s, **no** system notification.
   - **Another tab in front** → a system notification "💪 Boost from Didi".
   - **All Study Buddy tabs closed** (Brave still running) → the notification still appears. Tap it → the app opens on Home.
4. Turn **off** "Show boost messages on the lock screen" → send again → "💪 You got a boost", no text.
5. Auto-stop: easiest to leave for the phone test; or ask Claude to "time-travel" a test session.

> On a Mac, notifications only show if macOS allows them for the browser: System Settings → Notifications → Brave Browser (or Google Chrome) → Allow.

### How it was tested
- **Server (22 checks, fake transport):** title/body/tag/TTL, every device of the student and none of the supporter's, Telegram boosts pushed too, the "hide text" version contains no name or text, no devices = no error, the 11th boost = no push, the cron job and the lazy check push once (two simultaneous reads → one push), and pressing Stop (even after 4h) sends nothing.
- **Real end to end (9 checks, headless Chrome + Google's push service):** app open → toast in ~1.3 s and no notification; tab hidden → notification and no duplicate from the app; **no app tab open** → notification arrives, and with text off it's the generic one; Didi opening her overview auto-stops a 5h session → Rahul gets "⏹️ Session stopped".
- Old suites still pass: boost API 40, Telegram bot 48, push Step 2 42.

---

## Step 5: Pomodoro alerts with the app closed 🍅⏰

### The problem
Before, the "round done" / "break over" alerts came from the **app** (a chime and a browser notification). When the phone is locked or the app is closed, the app's code doesn't run, so nothing happened. Somebody has to notice the moment and send a push: the **server**.

### Who notices? The Pomodoro ticker
`server/src/jobs/pomodoroTicker.js` runs **inside the server** every **20 seconds**:
```
every 20 s:  checkPomodoroSessions()
  for each running Pomodoro session → bringUpToDate():
     auto-stop rule hit?         → close it (⏹️ push, Telegram)
     focus round finished?       → save the break (☕ Telegram to supporters) + 🍅 push
     break over, not tapped yet? → ⏰ push (once)
```
`bringUpToDate()` is the **same** function the app's own reads use, so the ticker, the app, Didi's screen and the cron job always apply the same rules.

| Push | Title · body | Details |
|---|---|---|
| Round done | **🍅 Round 2 done!** · Take a 5-min break ☕ (every 4th: "Long break: 15 min. You earned it 🌟") | TTL = break length: late is useless |
| Break over | **⏰ Break over!** · Tap to start round 3 of Physics 💪 | TTL 15 min |

Both use `urgency: 'high'` (deliver now, even in battery saver) and the tag `study-buddy-timer`, so "break over" **replaces** "round done": one timer alert at a time.

### "Once" with two servers or two checks at the same moment
- **Round done:** the break is saved only if the session still has the same number of pauses (`$size` filter), so only one check wins and only the winner sends.
- **Break over:** we store `breakOverPushedAt` on that break, using an update that only matches if it's **not set yet** (`$elemMatch … breakOverPushedAt: null`). Tested: three checks at the same moment → one push.

### Why a ticker, not cron-job.org?
cron-job.org can call us every few minutes at best, and a break is 5 minutes. An in-process timer is free and precise. **But** it only runs while the server is awake. On Render's free plan the server sleeps after 15 min without requests, and the **cron job every 14 min keeps it awake**. So **set up cron-job.org** (Block 1); without it, timer alerts can be missed while nobody uses the app. (The data stays correct either way: the lazy checks fix it later.)

### `POMODORO_TICKER=on|off`
Your laptop and Render use the **same database**. If both run a ticker, the guards above prevent double messages, but your laptop would also work on real students' sessions with whatever code you're editing. After deploying, set `POMODORO_TICKER=off` in your **local** `server/.env` (or, better, use a separate local database). Render keeps the default `on`.

### The app's side (`useRunningTimer`)
- With push **on** for this device, the app only **chimes**. The notification comes from the server, so there's no double alert.
- When the break is over while the app is alive, it asks the server to check in at once, so "⏰ Break over" reaches your **other** devices immediately instead of on the next tick.
- iPhone note: Apple always shows pushes (see Step 3), so with the app open you get the chime **and** a banner.

### 🧪 Test it on your laptop
Your local server runs the ticker (default `on`).
1. `cd client && npm run build && npm run preview` → http://localhost:4173, log in as Rahul (notifications on).
2. Settings → Focus timer: set **Focus 5 min, Short break 1 min** (the shortest), Save.
3. Home → **Pomodoro** → Start. Then **close all Study Buddy tabs** (keep the browser running).
4. ~5 min later (+ up to 20 s): **🍅 Round 1 done!** · Take a 1-min break ☕
5. ~1 min later: **⏰ Break over!** · Tap to start round 2 of …: tap it, the app opens, then tap **Start next round**.
6. Put your focus settings back afterwards.

### How it was tested
- **Server (22 checks, fake transport + time travel):** break saved at the exact end of the round, texts, tag, urgency high, TTLs (5 min / 15 min long break / 15 min break-over), no repeat on later ticks, three simultaneous checks → one "break over", no "break over" after an early "Start next round", long break after round 4, normal sessions ignored, the ticker sends on its own and stops when stopped.
- **Real end to end (headless Chrome + Google):** with **no app open**, the real ticker saved the break and the 🍅 push arrived, then ⏰ replaced it, and only once; with the app open, the app switched to the break and no system notification appeared.

---

## Later changes (owner, 2026-12-11)

### No "Send a test" and no "Turn off" buttons
The card is now just **Turn on** plus the lock-screen switch. To stop notifications, the student uses the phone's or browser's own settings (the card says so). If they block them there, the browser drops the subscription, the push service answers 410, and our server deletes the device (Step 2). Logout still removes the device automatically. `POST /api/push/test` still exists, for troubleshooting only.

### The status-bar icon (badge)
On Android a notification has two pictures:
| | Shown | Rules |
|---|---|---|
| `icon` | inside the notification, in colour | any picture: we use the app icon |
| `badge` | tiny, in the **status bar** at the top | Android paints it in **one colour**, using only its **shape** (transparency) |

We first used the app icon as the badge. It's a full square, so its shape is… a square, and phones showed a **white square**. Now the badge is `client/public/notification-badge.png` (96×96): the logo's ring + open book as a **white shape on transparent**. Its source is `notification-badge.svg`, rendered to PNG with headless Chrome. It's in `includeAssets`, so it's cached for offline use.

---

## The 11 PM day summary 🌙 (owner, 2026-12-14)

Every evening at **11 PM (India time)** the student gets a short look at their day, with a nudge to do a bit more. Two ways, same words (`utils/daySummary.js`, an **identical copy** in server and client, like `sessionClock.js`):

| App | What happens |
|---|---|
| **Open on Home** (23:00–23:59) | A popup. Shown **once a day per device** (remembered in `localStorage` as `studybuddy:daySummarySeen`). Not while a session is running: it appears after Stop. |
| **Closed** | A push notification (`kind: 'day-summary'`, `tag: 'day-summary'`) on every device where notifications are on. TTL = until midnight (a summary of "today" arriving tomorrow would be confusing). Tapping it opens Home. |

What it says (never shaming):
| Today | Title · text |
|---|---|
| Goal reached | 🎉 Goal done! · You studied 4h 20m today. 🔥 5-day streak, see you tomorrow! |
| Half the goal or more | 🔥 Streak kept: 4 days! · 2h 30m today. Just 1h 30m short of your goal. Tomorrow, let's go for the full 4h! |
| Less than half | 🌙 You studied 1h 15m today · Your 3-day streak needs 45m more before midnight. You can do it! 💪 (only if there's still time; otherwise "Let's aim for a bit more tomorrow 💪") |
| Nothing | 🌙 No study today, and that's okay · Tomorrow is a fresh start ✨ (or how to save the streak, if there's time) |

### How the push is sent exactly once
- The **ticker** (every 20 s) and the **cron job** (every 10 min, as a backup) both call `sendDaySummaries()` in `services/daySummary.service.js`. Outside 23:00–23:59 it returns at once without touching the database.
- Per student it first **claims** the day: `Settings.nightSummarySentOn` is set to today with a filter that only matches if it isn't today yet. Only the caller that wins that update sends, so the ticker and the cron job running together still send **one** push.
- Skipped: students without a device, with the summary turned off, and anyone **studying right now** (retried on the next tick, so a session stopped at 23:30 still gets it).

### The switch
Settings → Notifications → **Day summary at 11 PM** (`Settings.nightSummaryEnabled`, default **on**) turns off both the popup and the push, on all devices. It's private: supporters never see the summary.

### How it was tested
- **Texts + times (19 checks):** every case above, the "can the streak still be saved" maths, 23:00–23:59 only, minutes until midnight, both copies identical.
- **Server (18 checks, fake transport + fake "now"):** nothing at 22:59 or 00:05, sent at 23:10 with the right text and TTL, once only, off / no device / supporter skipped, running session skipped until stopped, three simultaneous runs → one push, sent again the next evening.
- **Browser (22 checks, test server clock moved to 23:10):** popup text, focus + Escape + tap outside, not again after reload, the Settings switch turns it off, nothing while studying and shown after Stop, goal-met and no-study versions, never on the supporter's screens, light + dark.

---

## Why notifications went off by themselves, and the fixes (owner, 2027-01-02)

| Why | Fix |
|---|---|
| The login ended after 7 days, even for someone who used the app every day, and that also switched notifications off | The login now renews itself: when it is older than 1 day, any page load gives it 7 new days (`requireAuth.js`, `shouldRenewToken`). Only 7 days **without** opening the app log you out |
| The browser threw the address away or changed it | The app keeps a note of this device's address. On opening it, or coming back to it, the app makes a new address and deletes the dead one (`pushAccount.js`) |
| The student blocked notifications in the browser or phone | The app can't undo that. Home shows "Notifications are off on this device" with "Show me how" (✕ hides it for a week). Once allowed again, they come back by themselves |

What the app still can't know: the phone's own "Do not disturb" or battery saver, and a browser that was uninstalled (the server notices at the next push, 404/410).

### Supporters see On / Off
The supporter's list and the student's page show whether notifications are on (`notificationsOn` = at least one saved device). No device names, no numbers. The student is told in Settings → Notifications and in "What your supporters can see".
