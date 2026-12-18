const express = require("express");
const { getSnapshot } = require("../sockets/ticker");

const router = express.Router();

// GET /api/ticker/snapshot — current state of all "live" matches.
// The frontend calls this once on page load (Pusher has no equivalent of
// Socket.io's "send the new client a snapshot on connect"), then relies on
// Pusher's "match_update" / "snapshot" events for everything after that.
router.get("/snapshot", (req, res) => {
  res.json(getSnapshot());
});

module.exports = router;
