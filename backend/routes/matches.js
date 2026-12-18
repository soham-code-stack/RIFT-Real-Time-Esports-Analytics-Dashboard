const express = require("express");
const mongoose = require("mongoose");
const MatchHistory = require("../models/MatchHistory");
const requireAuth = require("../middleware/auth");
const { computeFormIndex, computeTiltDetection, generateAutoInsights, computeWhatIfSimulator, answerQuestion, QUESTIONS } = require("../utils/insights");

const router = express.Router();
router.use(requireAuth); // every route below requires a logged-in user

// GET /api/matches — list the logged-in user's match history, newest first
router.get("/", async (req, res) => {
  const matches = await MatchHistory.find({ user: req.user.id }).sort({ playedAt: -1 });
  res.json(matches);
});

// POST /api/matches — log a new (mock) match result
router.post("/", async (req, res) => {
  try {
    const { game, opponent, result, kills, deaths, assists, resourceFarm, playedAt, notes } = req.body;

    if (!game || !result || kills === undefined || deaths === undefined) {
      return res.status(400).json({ message: "game, result, kills and deaths are required." });
    }

    const match = await MatchHistory.create({
      user: req.user.id,
      game,
      opponent,
      result,
      kills,
      deaths,
      assists,
      resourceFarm,
      playedAt,
      notes,
    });

    res.status(201).json(match);
  } catch (err) {
    res.status(500).json({ message: "Could not save match.", error: err.message });
  }
});

// DELETE /api/matches/:id
router.delete("/:id", async (req, res) => {
  const deleted = await MatchHistory.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!deleted) return res.status(404).json({ message: "Match not found." });
  res.json({ message: "Match deleted." });
});

// GET /api/matches/stats — aggregated numbers for the dashboard charts
// (win rate, overall K/D, and a per-match timeline for the trend chart)
router.get("/stats", async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.user.id);

  const [summary] = await MatchHistory.aggregate([
    { $match: { user: userId } },
    {
      $group: {
        _id: null,
        totalMatches: { $sum: 1 },
        wins: { $sum: { $cond: [{ $eq: ["$result", "win"] }, 1, 0] } },
        losses: { $sum: { $cond: [{ $eq: ["$result", "loss"] }, 1, 0] } },
        draws: { $sum: { $cond: [{ $eq: ["$result", "draw"] }, 1, 0] } },
        totalKills: { $sum: "$kills" },
        totalDeaths: { $sum: "$deaths" },
        totalAssists: { $sum: "$assists" },
      },
    },
  ]);

  const timeline = await MatchHistory.find({ user: userId })
    .sort({ playedAt: 1 })
    .select("playedAt kills deaths result game -_id");

  if (!summary) {
    return res.json({
      totalMatches: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      winRate: 0,
      overallKD: 0,
      timeline: [],
    });
  }

  const winRate = summary.totalMatches
    ? Number(((summary.wins / summary.totalMatches) * 100).toFixed(1))
    : 0;
  const overallKD = summary.totalDeaths
    ? Number((summary.totalKills / summary.totalDeaths).toFixed(2))
    : summary.totalKills;

  res.json({ ...summary, winRate, overallKD, timeline });
});

// GET /api/matches/insights — Form Index + Tilt Detection, derived from the
// player's own match history. See utils/insights.js for the formulas.
router.get("/insights", async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.user.id);

  const matches = await MatchHistory.find({ user: userId })
    .sort({ playedAt: 1 })
    .select("result kills deaths playedAt -_id");

  const plainMatches = matches.map((m) => m.toObject());

  res.json({
    formIndex: computeFormIndex(plainMatches),
    tiltDetection: computeTiltDetection(plainMatches),
  });
});

// GET /api/matches/auto-insights — plain-language observations mined from
// match history (late-night win rate, best game, longest streak, etc).
router.get("/auto-insights", async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.user.id);
  const matches = await MatchHistory.find({ user: userId })
    .sort({ playedAt: 1 })
    .select("result kills deaths game playedAt -_id");

  res.json(generateAutoInsights(matches.map((m) => m.toObject())));
});

// GET /api/matches/what-if?stopAfter=2 — simulates "what if I stopped
// playing for the day after N losses in a row" and compares win rates.
router.get("/what-if", async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.user.id);
  const stopAfter = Math.max(1, Math.min(5, parseInt(req.query.stopAfter, 10) || 2));

  const matches = await MatchHistory.find({ user: userId })
    .sort({ playedAt: 1 })
    .select("result kills deaths playedAt -_id");

  res.json(computeWhatIfSimulator(matches.map((m) => m.toObject()), stopAfter));
});

// GET /api/matches/ask — list of available canned questions (for the UI to
// render as buttons).
router.get("/ask", async (req, res) => {
  res.json(Object.entries(QUESTIONS).map(([id, q]) => ({ id, question: q.question })));
});

// GET /api/matches/ask/:questionId — the real, computed answer to one of
// the canned questions above, based on the player's own match history.
router.get("/ask/:questionId", async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.user.id);
  const matches = await MatchHistory.find({ user: userId })
    .sort({ playedAt: 1 })
    .select("result kills deaths game playedAt -_id");

  const result = answerQuestion(req.params.questionId, matches.map((m) => m.toObject()));
  if (result.error) return res.status(404).json(result);
  res.json(result);
});

module.exports = router;
