require("dotenv").config();

const express = require("express");
const cors = require("cors");
const Pusher = require("pusher");

const connectDB = require("./config/db");
const { startTicker } = require("./sockets/ticker");

const authRoutes = require("./routes/auth");
const matchRoutes = require("./routes/matches");
const teamRoutes = require("./routes/teams");
const gameRoutes = require("./routes/games");
const tickerRoutes = require("./routes/ticker");

const app = express();

// CLIENT_ORIGIN can be a single URL or a comma-separated list (e.g. your
// local dev URL + your deployed Vercel URL), so CORS works in both places
// without needing separate .env files.
const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim());

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests with no origin (e.g. server-to-server, curl, health checks)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS blocked for origin: ${origin}`));
      }
    },
  })
);
app.use(express.json());

// --- REST API routes ---
app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/teams", teamRoutes);
app.use("/api/games", gameRoutes);
app.use("/api/ticker", tickerRoutes);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// --- Pusher (managed realtime) for the live ticker ---
function isRealValue(value) {
  return Boolean(value) && !value.startsWith("your_pusher");
}

const pusherConfigured =
  isRealValue(process.env.PUSHER_APP_ID) &&
  isRealValue(process.env.PUSHER_KEY) &&
  isRealValue(process.env.PUSHER_SECRET) &&
  isRealValue(process.env.PUSHER_CLUSTER);

if (pusherConfigured) {
  const pusher = new Pusher({
    appId: process.env.PUSHER_APP_ID,
    key: process.env.PUSHER_KEY,
    secret: process.env.PUSHER_SECRET,
    cluster: process.env.PUSHER_CLUSTER,
    useTLS: true,
  });
  startTicker(pusher);
} else {
  console.warn(
    "[ticker] Pusher credentials are missing from backend/.env — the live ticker will not broadcast updates.\n" +
      "         Get free credentials at https://pusher.com and fill in PUSHER_APP_ID / PUSHER_KEY / PUSHER_SECRET / PUSHER_CLUSTER."
  );
}

// --- Boot sequence ---
const PORT = process.env.PORT || 5000;

connectDB().finally(() => {
  app.listen(PORT, () => {
    console.log(`[server] REST API listening on http://localhost:${PORT}`);
    console.log(
      pusherConfigured
        ? "[server] Live ticker is broadcasting over Pusher."
        : "[server] Live ticker is idle (Pusher not configured)."
    );
  });
});
