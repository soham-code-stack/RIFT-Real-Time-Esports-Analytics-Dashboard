const mongoose = require("mongoose");

const TeamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    tag: { type: String, required: true, trim: true, maxlength: 6 }, // e.g. "TL", "FNC"
    game: { type: String, required: true, trim: true }, // e.g. "Valorant", "League of Legends"
    logoColor: { type: String, default: "#22D3EE" },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Team", TeamSchema);
