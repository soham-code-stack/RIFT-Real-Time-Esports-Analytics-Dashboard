# RIFT — Esports Analytics Dashboard

## What this project is

RIFT is a full-stack MERN web app that lets a player create a profile, log
their match results, and see their performance visualized on a dashboard —
kills/deaths trends, win rate, full match history, and four derived insights
(**Form Index**, **Tilt Detection**, **Auto Insights**, and the **What-If
Simulator**, all explained below) — alongside a **live esports news feed**
(real headlines from public RSS feeds) and a **trending games** panel
pulled from a real public gaming API (IGDB). A public **landing page**
explains all of this before anyone logs in.

It's built as a portfolio/resume project demonstrating: REST API design,
JWT authentication, MongoDB schema + aggregation-pipeline design, consuming
RSS feeds and third-party APIs with caching and graceful failure, applying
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
| News ingestion | rss-parser (public esports RSS feeds) |
| HTTP client | axios |
| Backend framework | Node.js + Express |
| Database | MongoDB Atlas (via Mongoose ODM) |
| Auth | JWT (jsonwebtoken) + bcrypt password hashing |
| External API | IGDB (via Twitch OAuth) — trending games |

---

## Architecture

```
┌───────────────────────────────────────────────────────────┐
│                   React Client (Vite)                     │
│            Tailwind CSS  +  Recharts  +  lucide           │
│  Pages: Landing, Login, Register, Dashboard, 404          │
│  Components: Navbar, NewsFeed, StatsCharts, InsightsPanel,│
│              AutoInsights, WhatIfSimulator, MatchLogForm, │
│              MatchHistoryTable, TrendingGames             │
└───────────────────────────┬───────────────────────────────┘
                            │ HTTP (axios, JWT in Authorization header)
                            ▼
┌───────────────────────────────────────────────────────────┐
│               Node.js + Express Backend                   │
│  Routes: /api/auth  /api/matches  /api/teams              │
│          /api/games  /api/news                            │
└───────┬──────────────────┬──────────────────┬─────────────┘
        │ Mongoose         │ axios            │ rss-parser
        ▼                  ▼                  ▼
┌───────────────┐  ┌────────────────┐  ┌───────────────────┐
│ MongoDB Atlas │  │ IGDB (Twitch   │  │ Esports RSS feeds │
│ Users / Teams │  │ OAuth) →       │  │ (Dot Esports,     │
│ MatchHistory  │  │ Trending Games │  │ ESTNN, ...) →News │
└───────────────┘  └────────────────┘  └───────────────────┘
```

### Where the real data comes from

The **Trending Games** panel calls a real external API (IGDB, authenticated
through Twitch OAuth) and the **News** card reads real public RSS feeds from
esports outlets. Both go through the backend, which keeps credentials
server-side, caches responses (10 and 15 minutes), and tolerates a source
being down.

### A note on hosting the backend

On a free hosting tier (e.g. Render's free web service), the backend sleeps
after ~15 minutes without requests, so the first visit after a quiet period
can take up to about a minute to wake it. `NewsFeed.jsx` shows a
plain-language note if its request takes more than 4 seconds, so this reads
as an explained wait rather than a silent delay. Anyone visiting while the
backend is already awake sees no delay, and MongoDB Atlas and IGDB are
unaffected (they're managed services that don't sleep).

---

## Folder structure

```
esports-dashboard/
├── backend/
│   ├── server.js            # Express app + CORS (multi-origin)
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
│   │   └── news.js          # GET / (esports RSS headlines, cached 15 min)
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
│   │   ├── pages/
│   │   │   ├── Landing.jsx           # public marketing/home page (bento feature grid)
│   │   │   ├── Login.jsx, Register.jsx, Dashboard.jsx
│   │   │   └── NotFound.jsx          # custom 404 page
│   │   └── components/
│   │       ├── Navbar.jsx, Breadcrumbs.jsx, ErrorBoundary.jsx
│   │       ├── NewsFeed.jsx          # esports headlines + wake-up note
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

4. **News feed**: `NewsFeed.jsx` calls `/api/news`. The backend downloads
   several public esports RSS feeds (no API key), merges the items
   newest-first, skips any feed that is down, and caches the result for 15
   minutes. Clicking a headline opens the article on the source site.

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
