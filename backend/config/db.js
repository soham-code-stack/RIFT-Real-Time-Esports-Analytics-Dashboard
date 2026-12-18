const mongoose = require("mongoose");

// Connects to MongoDB Atlas using the URI from .env.
// The server still boots without a working DB connection (so you can
// look at the frontend / trending games / live ticker right away),
// but anything touching Users, Teams or MatchHistory will fail until
// MONGO_URI is set correctly.
async function connectDB() {
  const uri = process.env.MONGO_URI;

  if (!uri || uri.includes("your_mongodb_atlas_connection_string_here")) {
    console.warn(
      "[db] MONGO_URI is not set in backend/.env — skipping DB connection.\n" +
        "     Auth, teams and match-history routes will not work until you add it."
    );
    return;
  }

  try {
    await mongoose.connect(uri);
    console.log("[db] Connected to MongoDB Atlas");
  } catch (err) {
    console.error("[db] MongoDB connection failed:", err.message);
    console.error(
      "     Check that your IP is allow-listed in Atlas -> Network Access, and that the URI/password are correct."
    );
  }
}

module.exports = connectDB;
