require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");

const authRoutes = require("./routes/auth");
const matchRoutes = require("./routes/matches");
const teamRoutes = require("./routes/teams");
const gameRoutes = require("./routes/games");
const newsRoutes = require("./routes/news");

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
app.use("/api/news", newsRoutes);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});


// --- Boot sequence ---
const PORT = process.env.PORT || 5000;

connectDB().finally(() => {
  app.listen(PORT, () => {
    console.log(`[server] REST API listening on http://localhost:${PORT}`);
  });
});
