// Optional helper: populates the database with a demo user, a couple of
// teams, and some fake match history so the dashboard charts have data
// to show right after setup. Run with: npm run seed
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");
const Team = require("../models/Team");
const MatchHistory = require("../models/MatchHistory");

async function seed() {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is not set in backend/.env — cannot seed.");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected. Seeding demo data...");

  await Promise.all([User.deleteMany({}), Team.deleteMany({}), MatchHistory.deleteMany({})]);

  const demoUser = await User.create({
    username: "demoPlayer",
    email: "demo@example.com",
    password: "password123",
    gamerTag: "DemoPlayer#001",
    mainGame: "Valorant",
  });

  const team = await Team.create({
    name: "Sentinel Owls",
    tag: "SOWL",
    game: "Valorant",
    createdBy: demoUser._id,
    members: [demoUser._id],
  });

  demoUser.team = team._id;
  await demoUser.save();

  const results = ["win", "win", "loss", "win", "draw", "loss", "win", "win", "loss", "win"];
  const matches = results.map((result, i) => ({
    user: demoUser._id,
    game: "Valorant",
    opponent: `Rival Squad ${i + 1}`,
    result,
    kills: Math.floor(Math.random() * 15) + 5,
    deaths: Math.floor(Math.random() * 12) + 3,
    assists: Math.floor(Math.random() * 8),
    resourceFarm: Math.floor(Math.random() * 5000) + 1000,
    playedAt: new Date(Date.now() - (results.length - i) * 24 * 60 * 60 * 1000),
  }));

  await MatchHistory.insertMany(matches);

  console.log("Seed complete.");
  console.log("Demo login -> emailOrUsername: demoPlayer  |  password: password123");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
