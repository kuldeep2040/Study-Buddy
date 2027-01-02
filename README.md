# 📚 Study Buddy

**A study tracker for students that keeps the people who support them in the loop, with consent, transparency and read-only access built in.**

Students track focused study time (with a Pomodoro timer), build streaks, plan spaced revisions and log mock tests. Parents, mentors and friends get live updates on **Telegram** and a **read-only dashboard**, and can cheer the student on with one-tap **boosts**. Everything that is shared is spelled out inside the app.

**🌐 Live app:** [study-buddy-ks.vercel.app](https://study-buddy-ks.vercel.app/)

![Node](https://img.shields.io/badge/Node-%E2%89%A520-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-PWA-646CFF?logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)

<!-- Add screenshots here, e.g.:
<p align="center">
  <img src="docs/screenshots/home.png" width="260" />
  <img src="docs/screenshots/stats.png" width="260" />
  <img src="docs/screenshots/supporter.png" width="260" />
</p>
-->

---

## 💡 The idea

Exam prep is lonely, and the people who want to help usually don't know how. Study Buddy gives the **student** a focused, motivating tool, and gives **supporters** a calm window into the student's effort. They see the work being done, not the student's private details.

The design rule behind every feature: **the student always knows exactly what is shared.** The app lists what supporters can see, what they can do, and what they can never see.

---

## ✨ Features

### 🎓 For students

| | Feature | What it does |
|---|---|---|
| ⏱️ | **Study sessions** | Start, pause, resume and stop a session per subject. A summary appears when you finish. |
| 🍅 | **Pomodoro mode** | Configurable focus rounds, short and long breaks (default 25 / 5 / 15 min, long break every 4 rounds). Includes a fullscreen timer and optional sounds. |
| 🔥 | **Streaks** | A day counts when you study at least **half your daily goal**. Today never breaks a streak, only a finished day below the bar does. |
| 🎯 | **Daily goal** | Set a goal (15 min to 16 h) and watch a progress ring fill up. |
| 🧠 | **Spaced revision planner** | Topics you study are scheduled for revision on days **1, 3, 7 and 21**. Missed revisions show as "N days late", and later ones shift so the spacing stays intact. |
| 📝 | **Mock test tracker** | Log scores, per-subject marks, mistakes (wrong / silly / not attempted), rank and percentile, with a score graph over time. |
| ⏳ | **Exam countdowns** | Track multiple exams (JEE Main, boards and so on) with live countdowns and a 7-day study pace. |
| 📊 | **Stats and calendar** | Weekly bars, per-subject breakdown, month calendar and full study history. |
| 🌙 | **11 PM day summary** | A gentle end-of-day recap, as a popup in the app or a push notification, with a nudge to save the streak and never any shaming. |
| 💬 | **Daily quotes** | Four motivational quotes a day (morning, afternoon, evening, night), in English and Hindi. |
| 🎨 | **Light / dark / auto theme** | Follows your device and switches live. |
| 📱 | **Installable PWA** | Add to home screen and use it like a native app. |

### 🤝 For supporters

| | Feature | What it does |
|---|---|---|
| 🔗 | **Invite-code linking** | The student generates a short-lived invite code and the supporter redeems it. Either side can end the link at any time. |
| 👀 | **Read-only dashboard** | See who is studying right now, today's progress, streak, weekly and monthly views, history, revision status and mock test results for each linked student. |
| 📲 | **Telegram updates** | Get a message when the student starts, pauses, resumes or stops, at each Pomodoro break, on auto-stop, and when a mock test is logged. |
| 💪 | **Boosts** | Send one-tap encouragement ("Keep going! 💪", "Shabaash! Lage raho 🔥") or write your own, from the app **or directly from Telegram** with `/boost`. Limited to 10 a day per student. |
| ↩️ | **Boost replies** | The student can reply with ❤️ Thanks, 👍 Okay or their own words, and the supporter sees it in the app and on Telegram. |

### 🔔 Push notifications (works with the app closed)

Real **Web Push** (VAPID + encrypted payloads, no third-party service) delivers:

- 💪 **Boosts**, with an option to hide the name and text on the lock screen
- 🍅 **Pomodoro "round done"** and ⏰ **"break over"** alerts, sent by a server-side ticker that checks every 20 seconds
- ⏹️ **Auto-stop** alerts when a session is closed for hitting the study limit or a long pause
- 🌙 **The 11 PM day summary**

Smart delivery details: no duplicate alert when the app is already open on screen, same-tag notifications replace each other, dead devices are cleaned up automatically, and each event is claimed atomically so it sends **exactly once** even with several checks running at the same time.
Full walkthrough: [`docs/push-notifications.md`](docs/push-notifications.md)

### 🛡️ Security and abuse protection

- **Rate limiting** on login (per account **and** per IP), signup, change-password and invite codes. Only *failed* attempts count, and responses carry standard `RateLimit` / `Retry-After` headers. See [`docs/rate-limiting.md`](docs/rate-limiting.md).
- **Cookie-based JWT auth**: `httpOnly`, `secure` in production, `sameSite=lax`. Changing your password revokes every other session through a `tokenVersion` check.
- **Role-based access** (`student` / `supporter`, or both in one account with a profile switch) enforced on the server, with supporters limited to students they are actively linked to.
- **Request validation** with Zod on every endpoint, plus **Helmet**, strict **CORS** and small JSON body limits.
- **bcrypt** password hashing.
- **SSRF protection** for push: only genuine push-service hosts (FCM, Mozilla, Apple, Windows) are accepted as endpoints.
- **Timing-safe secret comparison** for the Telegram webhook and cron endpoints.
- **Fail-safe integrations**: Telegram and push errors are caught and logged, so they never break the app.

### 🔍 Transparency by design

Settings includes a plain-language **"What supporters see"** panel, and a note on the home screen names exactly who your data is shared with. Supporters can **never** change anything, see your email, password or settings, or see anything after they stop following you.

---

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Client["client (React 19 + Vite PWA) on Vercel"]
        UI[Student & supporter UI]
        SW[Service worker<br/>push-sw.js]
    end
    subgraph Server["server (Node 20 + Express 5) on Render"]
        API[REST API /api]
        Ticker[Pomodoro ticker<br/>every 20s]
        Jobs[Cron jobs<br/>auto-stop · day summary]
    end
    DB[(MongoDB Atlas)]
    TG[Telegram Bot API]
    Push[Browser push services<br/>FCM · Apple · Mozilla]
    Cron[cron-job.org]

    UI -- "/api via Vercel rewrite" --> API
    API --> DB
    Ticker --> DB
    Jobs --> DB
    API -- "updates · /boost" --> TG
    TG -- "webhook" --> API
    API -- "Web Push (VAPID)" --> Push --> SW
    Cron -- "x-cron-secret" --> Jobs
```

### Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, React Router 7, Vite, Tailwind CSS 4, Axios, `vite-plugin-pwa` (Workbox) |
| Backend | Node.js 20+, Express 5, Mongoose 9, Zod, `express-rate-limit`, Helmet, `web-push`, `jsonwebtoken`, `bcryptjs` |
| Database | MongoDB Atlas, with indexes that enforce rules (one active session per user, one open link per pair) |
| Integrations | Telegram Bot (webhook), Web Push (VAPID), cron-job.org |
| Hosting | Vercel (client), Render (server) |

### Project structure

```
Study-Buddy/
├── client/                      # React PWA
│   ├── public/push-sw.js        # Service worker: shows push notifications
│   └── src/
│       ├── pages/               # Home, Stats, Tests, Revise, Settings, Supporter views, Onboarding
│       ├── components/          # study, stats, revise, tests, supporter, settings, ui
│       ├── hooks/               # useStudySession, useRunningTimer, usePushNotifications, ...
│       └── api/                 # Axios API layer
├── server/
│   ├── src/
│   │   ├── routes/              # auth, sessions, links, supporter, boosts, push, revisions, ...
│   │   ├── controllers/         # Thin request handlers
│   │   ├── services/            # Business logic (sessions, Telegram bot, push, streaks, ...)
│   │   ├── models/              # User, Session, Settings, SupportLink, Boost, Topic, Revision, Exam, MockTest, PushSubscription
│   │   ├── middleware/          # requireAuth, requireRole, rateLimits, validate, errorHandler
│   │   ├── validators/          # Zod schemas
│   │   ├── jobs/pomodoroTicker.js
│   │   └── utils/               # streak, revisionSchedule, time (IST), sessionClock, ...
│   └── scripts/                 # Telegram webhook setup, test-data seeder
└── docs/                        # Push notifications and rate limiting guides
```

The server follows a clean **routes → controllers → services → models** layering, with validation and auth as middleware.

---

## 🔌 API overview

All routes live under `/api`.

| Area | Endpoints |
|---|---|
| **Auth** | `POST /auth/signup` · `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` · change password |
| **Sessions** | `POST /sessions/start` · `pause` · `resume` · `stop` · `GET /sessions/active` · `today` · `:id/summary` |
| **Subjects** | `GET / POST / PATCH / DELETE /subjects` |
| **Revision** | `GET / POST / PATCH / DELETE /topics` · `GET /revisions/today` · `POST /revisions/:id/done` · `undo` |
| **Exams and tests** | CRUD on `/exams` and `/mock-tests` |
| **Stats and history** | `GET /stats/streak` · `GET /history` |
| **Settings** | `GET / PATCH /settings` · `POST /onboarding/complete` |
| **Linking** | `POST /links/invite` · `GET /links` · redeem · `DELETE /links/:id` |
| **Supporter** | `GET /supporter/students` · `/students/:id/overview` · `history` · `revisions` · `mock-tests` · `boosts` · connect and disconnect Telegram |
| **Boosts** | `GET /boosts` · `POST /boosts/seen` · `:id/reply` · `:id/thanks` |
| **Push** | `GET /push/config` · `POST /push/subscribe` · `unsubscribe` |
| **Jobs and webhooks** | `POST /jobs/auto-stop` (cron secret) · `POST /telegram/webhook` (Telegram secret) |
| **Health** | `GET /health` |

## ☁️ Deployment

| Service | Setup |
|---|---|
| **Render** (server) | Root Directory `server` · Build `npm install` · Start `npm start` · add the env vars from `.env.example` |
| **Vercel** (client) | Root Directory `client` · Framework **Vite** · point the `/api` rewrite in `client/vercel.json` at your Render URL |
| **cron-job.org** | `POST /api/jobs/auto-stop` every 10–15 minutes with the `x-cron-secret` header. It also keeps a free-tier Render server awake for the Pomodoro ticker. |

Vercel proxies `/api` to Render, so the browser sees **one origin** and cookies just work.

---

## 🧩 Engineering highlights

- **Exactly-once notifications.** Atomic, filtered MongoDB updates ensure one winner per event (round done, break over, 11 PM summary) even with multiple checks in flight.
- **One source of truth for time.** The same `bringUpToDate()` logic runs for the app, the supporter's screen, the ticker and the cron job, so every view applies identical rules.
- **Database-enforced invariants.** Partial unique indexes guarantee one active session per user and one open support link per student and supporter pair, and TTL indexes auto-expire invite codes and seen boosts.
- **IST-aware dates.** Day boundaries, streaks, revisions and the daily boost limit all use India Standard Time.
- **Documented like a product.** The `docs/` folder contains beginner-friendly deep dives for the push and rate-limiting systems.

---

## 🗺️ Roadmap

- [ ] Shared rate-limit store (Redis or MongoDB) for multi-instance deployments
- [ ] Automated test suite in CI
- [ ] More supporter insights and weekly reports

*(Edit this list to match your real plans.)*

---

## 🤝 Contributing

Issues and pull requests are welcome. Please open an [issue](https://github.com/kuldeep2040/Study-Buddy/issues) first to discuss larger changes.

## 👤 Author

**Kuldeep**, [@kuldeep2040](https://github.com/kuldeep2040)

If this project helps you, give it a ⭐
