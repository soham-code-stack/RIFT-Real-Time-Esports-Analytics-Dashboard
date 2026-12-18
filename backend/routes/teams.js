const express = require("express");
const Team = require("../models/Team");
const requireAuth = require("../middleware/auth");

const router = express.Router();

// GET /api/teams — public list, used to populate the ticker's "known teams"
router.get("/", async (req, res) => {
  const teams = await Team.find().select("name tag game logoColor");
  res.json(teams);
});

// POST /api/teams — create a team (requires login)
router.post("/", requireAuth, async (req, res) => {
  try {
    const { name, tag, game, logoColor } = req.body;
    if (!name || !tag || !game) {
      return res.status(400).json({ message: "name, tag and game are required." });
    }

    const team = await Team.create({
      name,
      tag,
      game,
      logoColor,
      createdBy: req.user.id,
      members: [req.user.id],
    });

    res.status(201).json(team);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "A team with that name already exists." });
    }
    res.status(500).json({ message: "Could not create team.", error: err.message });
  }
});

module.exports = router;
