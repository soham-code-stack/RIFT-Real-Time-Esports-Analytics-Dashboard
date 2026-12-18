## Step 1: Install Node.js

1. Go to https://nodejs.org and download the **LTS** version for Windows.
2. Run the installer, accept the defaults, let it finish.
3. Open **Command Prompt** or **PowerShell** and check it worked:
   ```
   node -v
   npm -v
   ```
   Both should print a version number. If they don't, restart your terminal
   (and if that fails, restart your PC) — Windows sometimes needs a fresh
   terminal to pick up new PATH entries.

---

## Step 2: Get the project onto your machine

Unzip the project folder somewhere easy to find, e.g. `C:\Projects\esports-dashboard`.
You should see two folders inside it: `backend` and `frontend`, plus the two
README files.

---

## Step 3: Create a free MongoDB Atlas database

The backend needs a MongoDB connection string to store users, teams and match
history.

1. Go to https://www.mongodb.com/cloud/atlas/register and create a free account.
2. Create a new **free (M0) cluster** — the defaults are fine.
3. Under **Database Access**, add a database user with a username and password
   (write these down).
4. Under **Network Access**, click **Add IP Address** → **Allow Access from
   Anywhere** (`0.0.0.0/0`). This is fine for local development.
5. Once the cluster is created, click **Connect** → **Drivers**, and copy the
   connection string. It looks like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
6. Replace `<username>` and `<password>` with the ones you created, and add a
   database name before the `?`, e.g. `.../esports-dashboard?retryWrites=...`.
   Keep this string somewhere handy — you'll paste it into `.env` in Step 5.

---

## Step 4: Get free IGDB credentials (for the "Trending Games" section)

IGDB authenticates through Twitch, so this is a Twitch Developer app, not a
separate account:

1. Go to https://dev.twitch.tv/console/apps and log in with (or create) a
   free Twitch account. Twitch requires two-factor authentication to be
   enabled on the account before you can register an app.
2. Click **Register Your Application**. Name it anything, set the OAuth
   Redirect URL to `http://localhost`, and pick **Application Integration**
   as the category.
3. Once created, click **Manage** on your new app. Copy the **Client ID**.
4. Click **New Secret** to generate a **Client Secret**, and copy it too
   (you won't be able to see it again after leaving the page).

If you skip this step, everything else still works — the "Trending Games"
card will just show a friendly message telling you the credentials are
missing.

---

## Step 4b: Get free Pusher credentials (for the live ticker)

The live match ticker is powered by [Pusher](https://pusher.com), a managed
realtime service with a generous free tier (200,000 messages/day, 100
concurrent connections).

1. Go to https://pusher.com and sign up for free.
2. Create a new app under **Channels** — pick any name and the region
   closest to you.
3. Open the app and go to **App Keys**. You'll see four values:
   `app_id`, `key`, `secret`, `cluster`. Copy all four.

If you skip this step, everything else still works — the dashboard will just
show a message that the live ticker isn't configured.

---

## Step 5: Configure the backend

1. Open the `backend` folder.
2. Make a copy of `.env.example` and rename the copy to `.env` (same folder).
3. Open `.env` in Notepad (or any text editor) and fill in:
   ```
   PORT=5000
   MONGO_URI=<paste your MongoDB Atlas connection string from Step 3>
   JWT_SECRET=<type any long random string, e.g. mash your keyboard for 40 characters>
   JWT_EXPIRES_IN=7d
   TWITCH_CLIENT_ID=<paste your Twitch Client ID from Step 4>
   TWITCH_CLIENT_SECRET=<paste your Twitch Client Secret from Step 4>
   PUSHER_APP_ID=<from Step 4b>
   PUSHER_KEY=<from Step 4b>
   PUSHER_SECRET=<from Step 4b>
   PUSHER_CLUSTER=<from Step 4b>
   CLIENT_ORIGIN=http://localhost:5173
   ```
4. Save the file.

---

## Step 6: Install dependencies and start the backend

Open a terminal (Command Prompt / PowerShell) **inside the `backend` folder**:

```
cd C:\Projects\esports-dashboard\backend
npm install
```

This downloads all the packages the backend needs — only required once (or
whenever `package.json` changes).

Optional but recommended — populate the database with a demo account and some
fake match history so the dashboard isn't empty on first login:

```
npm run seed
```

This prints a demo login at the end:
```
Demo login -> emailOrUsername: demoPlayer  |  password: password123
```

Now start the backend:

```
npm run dev
```

You should see:
```
[db] Connected to MongoDB Atlas
[server] REST API listening on http://localhost:5000
[server] Live ticker is broadcasting over Pusher.
```

**Leave this terminal window open** — closing it stops the backend.

---

## Step 7: Configure and start the frontend

The frontend needs your Pusher **key** and **cluster** (the same two values
from Step 4b — not the app_id or secret, those stay backend-only).

1. Open the `frontend` folder.
2. Copy `.env.example` to `.env`.
3. Fill in:
   ```
   VITE_API_URL=http://localhost:5000/api
   VITE_PUSHER_KEY=<same key from Step 4b>
   VITE_PUSHER_CLUSTER=<same cluster from Step 4b>
   ```

Open a **second** terminal window, **inside the `frontend` folder**:

```
cd C:\Projects\esports-dashboard\frontend
npm install
npm run dev
```

You should see something like:
```
VITE v5.x.x  ready in 400 ms
➜  Local:   http://localhost:5173/
```

Open that URL in your browser (Chrome, Edge, Firefox — any modern browser
works).

---

## Step 8: Use the dashboard

- On the landing page, click **Get started** (or **Log in** if you ran the
  seed script — use `demoPlayer` / `password123`).
- You'll land on `/dashboard`: a live ticker at the top (this updates every
  few seconds automatically — no refresh needed), your stats charts, the
  Form Index / Tilt Detection cards, Auto Insights + "ask your data"
  buttons, the What-If Simulator, a form to log matches, your match history
  table, and a trending games section.
- Log a few matches through the form — the charts and insight cards above
  update instantly. Form Index needs at least 3 matches to show a score;
  Tilt Detection and the What-If Simulator need at least 5-6 with a couple
  of losing streaks mixed in to show something meaningful (see the
  troubleshooting note below for a quick way to test this).

---

## Every time after the first setup

You only need Steps 6 and 7's `npm run dev` commands (skip `npm install` and
`npm run seed` unless something changed):

**Terminal 1:**
```
cd C:\Projects\esports-dashboard\backend
npm run dev
```

**Terminal 2:**
```
cd C:\Projects\esports-dashboard\frontend
npm run dev
```

Then open `http://localhost:5173`.

---

## Troubleshooting

**"npm is not recognized as an internal or external command"**
Node.js isn't installed or your terminal needs restarting. Redo Step 1 and
open a brand-new terminal window.

**Backend logs `[db] MongoDB connection failed`**
- Double check the username/password in your `MONGO_URI` (a `#`, `%`, or `@`
  in your password needs to be URL-encoded — easiest fix is to pick a
  password with only letters and numbers).
- Confirm you did the "Allow Access from Anywhere" step in Atlas Network
  Access.

**Trending Games section shows an error**
Your `TWITCH_CLIENT_ID` / `TWITCH_CLIENT_SECRET` are missing or invalid in
`backend/.env`. Everything else
in the dashboard still works without it.

**Live ticker shows "Ticker offline" or "isn't configured yet"**
Your `frontend/.env` is missing `VITE_PUSHER_KEY` / `VITE_PUSHER_CLUSTER`, or
they don't match the values in `backend/.env`. Double-check both files use
the exact same key and cluster from your Pusher app's "App Keys" page.

**Ticker loads but no scores ever update**
The backend's `PUSHER_APP_ID` / `PUSHER_KEY` / `PUSHER_SECRET` /
`PUSHER_CLUSTER` in `backend/.env` are missing or wrong — check the backend
terminal for a `[ticker] Pusher credentials are missing` warning.

**You see a yellow "waking up" banner on the live ticker after hosting it**
That's expected, not a bug — see the "A note on hosting the backend" section
in README-OVERVIEW.md.

**Port already in use**
Something else on your machine is using port 5000 or 5173. Either close that
program, or change `PORT` in `backend/.env` (and update the frontend's
`.env` to match), or change the frontend port with `npm run dev -- --port 5174`.

---

## Deploying to production (Render + Vercel)

Both have free tiers that cover this project. Deploy the backend first,
since the frontend needs to know its URL.

### 1. Push your code to GitHub

Render and Vercel both deploy by connecting to a GitHub repo. Create a repo
and push the whole `esports-dashboard` folder (backend and frontend together
is fine — you'll point each service at its own subfolder).

### 2. Deploy the backend to Render

1. Go to https://render.com, sign up free, click **New** → **Web Service**.
2. Connect your GitHub repo.
3. Set:
   - **Root Directory**: `backend`
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: Free
4. Under **Environment Variables**, add every value from your
   `backend/.env` **except `PORT`** (Render sets that automatically) —
   `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `TWITCH_CLIENT_ID`,
   `TWITCH_CLIENT_SECRET`, `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`,
   `PUSHER_CLUSTER`. For `CLIENT_ORIGIN`, put `http://localhost:5173` for
   now — you'll update it in step 4 once you know your Vercel URL.
5. Also add your MongoDB Atlas cluster's IP allow-list entry if you haven't
   already set it to "Allow Access from Anywhere" — Render's servers don't
   have a fixed IP on the free tier.
6. Click **Create Web Service**. Once it deploys, copy its URL — it looks
   like `https://esports-dashboard-backend.onrender.com`.


### 4. Connect the two: update the backend's CORS setting

Now that you know your Vercel URL, go back to Render → your backend service
→ **Environment**, and update `CLIENT_ORIGIN` to:

```
CLIENT_ORIGIN=http://localhost:5173,https://your-app.vercel.app
```

(keeping `localhost:5173` in there means local development still works
too). Save — Render will automatically redeploy with the new value.
