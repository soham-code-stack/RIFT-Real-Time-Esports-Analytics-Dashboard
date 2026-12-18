const mongoose = require("mongoose");

// One document = one logged match result for the logged-in player.
// This is what powers the K/D, win-rate and match-history charts.
const MatchHistorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    game: { type: String, required: true, trim: true },
    opponent: { type: String, trim: true, default: "Unknown" },
    result: { type: String, enum: ["win", "loss", "draw"], required: true },
    kills: { type: Number, required: true, min: 0 },
    deaths: { type: Number, required: true, min: 0 },
    assists: { type: Number, default: 0, min: 0 },
    resourceFarm: { type: Number, default: 0, min: 0 }, // CS/gold/econ style metric, game-agnostic
    playedAt: { type: Date, default: Date.now },
    notes: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

// Virtual K/D that safely handles zero deaths
MatchHistorySchema.virtual("kd").get(function computeKD() {
  return this.deaths === 0 ? this.kills : Number((this.kills / this.deaths).toFixed(2));
});

MatchHistorySchema.set("toJSON", { virtuals: true });
MatchHistorySchema.set("toObject", { virtuals: true });

module.exports = mongoose.model("MatchHistory", MatchHistorySchema);
