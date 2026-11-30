const mongoose = require("mongoose");

const communitySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, lowercase: true },
  description: { type: String, required: true },
  topic: { type: String, required: true },
  type: {
    type: String,
    enum: ["Public", "Restricted", "Private"],
    default: "Public"
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model("Community", communitySchema);