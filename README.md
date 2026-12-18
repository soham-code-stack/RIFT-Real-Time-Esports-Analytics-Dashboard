# RIFT — Real-Time Esports Analytics Dashboard

## What this project is

RIFT is a full-stack MERN web app that lets a player create a profile, log
their match results, and see their performance visualized on a dashboard —
kills/deaths trends, win rate, full match history, and four derived insights
(**Form Index**, **Tilt Detection**, **Auto Insights**, and the **What-If
Simulator**, all explained below) — alongside a **live-updating tournament
ticker** (simulated, streamed over Pusher) and a **trending games** panel
pulled from a real public gaming API (IGDB). A public **landing page**
explains all of this before anyone logs in.

It's built as a portfolio/resume project demonstrating: REST API design,
JWT authentication, MongoDB schema + aggregation-pipeline design, real-time
push-based communication via Pusher, third-party API integration, applying
statistics to derive genuinely new insight (not just displaying raw numbers),
and a distinct, non-templated front-end UI built with React + Tailwind +
Recharts + lucide-react.

## What makes this different from a typical stat tracker

Sites like op.gg or Tracker.gg display raw stats per game. RIFT instead adds
four derived insights, all computed from the player's own logged matches:

- **Form Index** — a single 0-100 score blending a recency-weighted win rate
  and K/D (recent matches count more than older ones), so a player can see
  "am I hot or cold right now" as one number, independent of which game each
  match was in. Most trackers are single-game and never compute anything
  cross-game like this.
- **Tilt Detection** — compares a player's K/D and win rate on matches that
  immediately follow a 2-loss streak against their normal baseline, and
  surfaces it in plain language ("you tend to play worse right after a
  losing streak") only when both metrics actually drop by a meaningful
  margin. This is a genuine behavioral pattern, not just a stat — no
  mainstream tracker computes it.
- **Auto Insights** — a short feed of plain-language observations mined from
  match history: late-night win rate, weekday vs. weekend split, best game,
  longest win streak. Each is a real, checkable comparison over the data,
  not a guess. Also includes a small set of "ask your data" canned questions
  ("What's my best game?", "Do I play better on weekends?") — not free-form
  AI chat, but real computed answers over the player's own matches.
- **What-If Simulator** — replays match history under a simple house rule
  ("stop playing for the day after N losses in a row") and compares the
  resulting win rate against what actually happened, e.g. "if you stopped
  after 2 losses, your win rate would be 58% instead of 47%." The stop
  threshold (1-4 losses) is adjustable in the UI.

All four are simple, explainable formulas (see `backend/utils/insights.js`)
— no ML, no black box, no external AI API — deliberately, so every number
can be justified in one sentence in an interview.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend framework | React 18 (Vite) |
| Frontend routing | React Router v6 |
| Styling | Tailwind CSS (custom design tokens — no default theme) |
| Charts | Recharts (line chart + donut chart) |
| Icons | lucide-react |
| Real-time client | pusher-js |
| HTTP client | axios |
| Backend framework | Node.js + Express |
| Real-time delivery | Pusher (managed WebSocket service) |
| Database | MongoDB Atlas (via Mongoose ODM) |
| Auth | JWT (jsonwebtoken) + bcrypt password hashing |
| External API | IGDB (via Twitch OAuth) — trending games |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                   React Client (Vite)                       │
│      Tailwind CSS  +  Recharts  +  pusher-js                │
│  Pages: Login, Register, Dashboard                          │
│  Components: Navbar, LiveTicker, StatsCharts, InsightsPanel,│
│              MatchLogForm, MatchHistoryTable,               │
│              TrendingGames, StatSummary                     │
└───────────────┬─────────────────────────▲───────────────────┘
                │ HTTP (axios, JWT in      │ Pusher WebSocket
                │ Authorization header)    │ (channel: ticker-channel)
                ▼                          │
┌───────────────┴─────────────────────────┼─────────────────────┐
│               Node.js + Express Backend                       │
│             Routes: /api/auth /api/matches                    │
│          /api/teams /api/games /api/ticker                    │
│  sockets/ticker.js — simulated match engine, calls            │
│  pusher.trigger(...) on a timer to broadcast updates          │
└───────────────┬─────────────────────────▲─────────────────────┘
                │ Mongoose                │ axios
                ▼                          ▼
┌───────────────────────┐         ┌──────────────────────────────┐
│     MongoDB Atlas     │         │   IGDB (via Twitch OAuth)    │
│ Users / Teams /       │         │  (public, free tier)         │
│ MatchHistory          │         │  → "Trending Games" panel    │
└───────────────────────┘         └──────────────────────────────┘

                    Pusher (managed realtime service) sits between
                    the backend's trigger() calls and every browser's
                    subscription — it's the thing actually holding the
                    WebSocket connections open, not the Express server.
```

### Why the live ticker is simulated

Neither Riot Games nor Valve (Steam) publish a public, no-approval-needed API
for *live third-party tournament scores* — Riot's tournament APIs require a
production key application tied to a registered application, and Steam's Web
API doesn't expose live competitive match state at all. So the "live esports
ticker" feature is a self-contained simulation engine running on the backend
(`backend/sockets/ticker.js`): it invents a handful of matches between known
team names, advances a random match's score every few seconds, and calls
`pusher.trigger(...)` to broadcast both the updated scoreboard and a
play-by-play event. This is what lets the feature demonstrate genuine
real-time, push-based architecture (the actual resume-relevant skill) without
depending on credentials nobody can get instantly. The **Trending Games**
panel, by contrast, calls a real external API (IGDB, authenticated through
Twitch OAuth) with real credentials, fetching actual current game data over
axios — that part of "integration with live gaming APIs" is real.

### A note on hosting the backend

Pusher delivers updates to browsers, but something still has to *generate*
those updates on a schedule — that's the `setInterval` loop in
`sockets/ticker.js`, and it has to run somewhere persistent (not a serverless
function). On a free hosting tier (e.g. Render's free web service), that
process sleeps after ~15 minutes of no incoming HTTP requests. The frontend's
initial call to `/api/ticker/snapshot` on page load is what wakes it back up,
which can take up to about a minute on a cold start. `LiveTicker.jsx` shows a
plain-language banner ("the backend is waking up...") if that request takes
more than 4 seconds, so this shows up as an explained wait rather than a
silent, confusing delay. This only affects the first visitor after a quiet
period — anyone browsing while the backend is already awake sees no delay at
all, and MongoDB Atlas / IGDB / Pusher themselves are unaffected (they're
managed services, not something that sleeps).

---

## Folder structure

```
esports-dashboard/
├── backend/
│   ├── server.js            # Express app + Pusher bootstrap + CORS (multi-origin)
│   ├── config/db.js         # Mongoose connection
│   ├── models/
│   │   ├── User.js          # username/email/password (hashed), profile fields
│   │   ├── Team.js          # name/tag/game/members
│   │   └── MatchHistory.js  # one doc per logged match, virtual K/D field
│   ├── middleware/auth.js   # JWT verification middleware
│   ├── routes/
│   │   ├── auth.js          # POST /register, /login
│   │   ├── matches.js       # CRUD + /stats, /insights, /auto-insights, /what-if, /ask
│   │   ├── teams.js         # list/create teams
│   │   ├── games.js         # GET /trending (IGDB proxy, Twitch OAuth + caching)
│   │   └── ticker.js        # GET /snapshot (current live-match state)
│   ├── sockets/ticker.js    # simulated match engine, broadcasts via Pusher
│   ├── utils/
│   │   ├── insights.js      # Form Index, Tilt Detection, Auto Insights, What-If, Q&A
│   │   └── seed.js          # demo data seeding script
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── main.jsx / App.jsx        # routing, lazy-loaded pages, error boundary
│   │   ├── context/AuthContext.jsx   # login/register/logout, JWT in localStorage
│   │   ├── api/axios.js              # axios instance + 401 handling interceptor
│   │   ├── api/pusher.js             # shared Pusher client connection
│   │   ├── pages/
│   │   │   ├── Landing.jsx           # public marketing/home page (bento feature grid)
│   │   │   ├── Login.jsx, Register.jsx, Dashboard.jsx
│   │   │   └── NotFound.jsx          # custom 404 page
│   │   └── components/
│   │       ├── Navbar.jsx, Breadcrumbs.jsx, ErrorBoundary.jsx
│   │       ├── LiveTicker.jsx        # marquee scoreboard + event feed + wake-up banner
│   │       ├── StatsCharts.jsx       # K/D line chart, win-rate donut
│   │       ├── InsightsPanel.jsx     # Form Index + Tilt Detection cards
│   │       ├── AutoInsights.jsx      # mined observations + "ask your data" Q&A
│   │       ├── WhatIfSimulator.jsx   # stop-after-N-losses win-rate comparison
│   │       ├── StatSummary.jsx       # top-line number cards
│   │       ├── MatchLogForm.jsx      # log a new match
│   │       ├── MatchHistoryTable.jsx # list + delete matches
│   │       └── TrendingGames.jsx     # IGDB-powered game cards
│   ├── tailwind.config.js            # indigo/gold palette, Inter + Space Grotesk fonts
│   ├── vite.config.js                # sourcemaps off, vendor chunk splitting
│   └── .env.example
│
├── README-SETUP.md      # step-by-step install & run guide (Windows)
└── README-OVERVIEW.md   # this file
```

---

## How the pieces talk to each other

1. **Auth**: `Register`/`Login` post to `/api/auth/*`. The backend hashes
   passwords with bcrypt, and on success returns a signed JWT + user object.
   The frontend stores the token in `localStorage` and attaches it as
   `Authorization: Bearer <token>` to every subsequent axios request
   (`api/axios.js` interceptor). `middleware/auth.js` verifies that token on
   every protected route.

2. **Logging a match**: `MatchLogForm` posts to `/api/matches`. Each match
   document stores kills/deaths/assists/result; a Mongoose **virtual field**
   computes K/D on the fly so it's never stored redundantly.

3. **Dashboard stats**: `Dashboard.jsx` calls `/api/matches/stats`, which runs
   a **Mongoose aggregation pipeline** (`$group`, `$cond`) to compute total
   matches, wins/losses/draws, total kills/deaths, win rate, and overall K/D
   in a single database round-trip, plus a chronological timeline used for
   the K/D trend chart.

4. **Live ticker**: on load, the frontend fetches `/api/ticker/snapshot` once
   (this also wakes a sleeping backend, if applicable — see the hosting note
   above) to get all in-progress matches, then subscribes to a Pusher channel
   for everything after that. The backend's `sockets/ticker.js` calls
   `pusher.trigger(...)` roughly every 3 seconds with an updated scoreboard
   and a play-by-play event; Pusher pushes it straight to every subscribed
   browser. The frontend renders this as a scrolling marquee plus a short
   recent-events feed — no polling loop, no page refresh.

5. **Trending games**: `TrendingGames.jsx` calls `/api/games/trending`. The
   backend first exchanges its Twitch Client ID/Secret for a short-lived
   OAuth access token (cached until it's near expiry), then queries IGDB
   with that token — keeping all credentials server-side instead of exposing
   them to the browser — and caches the response for 10 minutes to stay
   well within IGDB's rate limits.

6. **Insights (Form Index + Tilt Detection)**: `InsightsPanel.jsx` calls
   `/api/matches/insights`. The backend pulls the player's full chronological
   match history and runs it through the pure functions in
   `utils/insights.js` — no extra database round-trips beyond the one fetch.
   Both insights gracefully report "not enough data yet" with a specific
   reason when the player hasn't logged enough matches, rather than showing
   a misleading number from a tiny sample.

7. **Auto Insights + "ask your data"**: `AutoInsights.jsx` calls
   `/api/matches/auto-insights` on load for the mined observations, and
   separately fetches the list of canned questions from `/api/matches/ask`.
   Clicking a question calls `/api/matches/ask/:questionId`, which runs a
   real computation over the player's own matches (not a canned string) and
   returns the answer.

8. **What-If Simulator**: `WhatIfSimulator.jsx` calls
   `/api/matches/what-if?stopAfter=N` whenever the dropdown changes. The
   backend groups matches into calendar-day "sessions," replays each session
   under the rule "stop after N losses in a row," and returns both the
   actual and simulated win rate for direct comparison.

---

