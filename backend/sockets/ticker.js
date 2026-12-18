// Simulates a handful of live esports matches and broadcasts score/event
// updates over Pusher (a managed realtime service) instead of running our
// own WebSocket server. There's no real tournament feed here (Riot/Valve
// don't expose one publicly for this use case) — this is intentionally a
// believable mock so the dashboard has something "live" to render.
//
// NOTE: this file still runs a setInterval loop inside the backend process.
// Pusher only handles *delivering* updates to browsers — something still has
// to *generate* them on a schedule, and that "something" is this file,
// running on whatever server hosts the backend. See README-OVERVIEW.md for
// what this means for hosting.

const TEAMS = [
  ["Team Liquid", "Fnatic"],
  ["Cloud9", "T1"],
  ["G2 Esports", "Natus Vincere"],
  ["100 Thieves", "DRX"],
];

const GAMES = ["Valorant", "League of Legends", "CS2"];

const EVENT_POOL = [
  "clutched a 1v3",
  "took first blood",
  "secured an ace",
  "won the pistol round",
  "planted the spike",
  "defused the bomb",
  "took down the dragon",
  "secured Baron Nashor",
];

const CHANNEL = "ticker-channel";

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[randomInt(0, arr.length - 1)];
}

function createMatch(id) {
  const [teamA, teamB] = pick(TEAMS);
  return {
    id,
    game: pick(GAMES),
    teamA,
    teamB,
    scoreA: 0,
    scoreB: 0,
    status: "live",
    startedAt: Date.now(),
  };
}

// Keep a small rotating pool of "live" matches in memory.
let matches = [createMatch(1), createMatch(2), createMatch(3)];
let nextId = matches.length + 1;

function startTicker(pusher) {
  // Every 3 seconds, nudge one random live match forward and broadcast it.
  const interval = setInterval(() => {
    const liveMatches = matches.filter((m) => m.status === "live");
    if (liveMatches.length === 0) return;

    const match = pick(liveMatches);
    const scoringTeam = Math.random() < 0.5 ? "A" : "B";
    if (scoringTeam === "A") match.scoreA += 1;
    else match.scoreB += 1;

    const event = {
      matchId: match.id,
      team: scoringTeam === "A" ? match.teamA : match.teamB,
      description: pick(EVENT_POOL),
      timestamp: Date.now(),
    };

    // End the match once someone reaches 13 rounds / kills-equivalent.
    if (match.scoreA >= 13 || match.scoreB >= 13) {
      match.status = "finished";
    }

    pusher.trigger(CHANNEL, "match_update", { match, event }).catch((err) => {
      console.error("[ticker] Pusher trigger failed:", err.message);
    });

    // Replace finished matches with a fresh one after a short delay,
    // so the ticker always has something live going on.
    if (match.status === "finished") {
      setTimeout(() => {
        matches = matches.map((m) => (m.id === match.id ? createMatch(nextId++) : m));
        pusher.trigger(CHANNEL, "snapshot", matches).catch((err) => {
          console.error("[ticker] Pusher trigger failed:", err.message);
        });
      }, 5000);
    }
  }, 3000);

  return () => clearInterval(interval);
}

function getSnapshot() {
  return matches;
}

module.exports = { startTicker, getSnapshot, CHANNEL };
