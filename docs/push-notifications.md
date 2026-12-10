# Push notifications in Study Buddy: a beginner's guide

This guide explains how Study Buddy sends notifications to a phone **even when the app is closed**.
It is written step by step, in the same order the feature was built.

> **Status:** Steps 1–2 are done (keys; saving devices + sending on the server). Steps 3–6 are added as they are built.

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
