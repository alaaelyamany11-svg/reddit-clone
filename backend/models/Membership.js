const mongoose = require("mongoose");
const ObjectId = mongoose.Schema.Types.ObjectId;

const schema = new mongoose.Schema({
  user: { type: ObjectId, ref: "User", required: true },
  community: { type: ObjectId, ref: "Community", required: true },
  role: {
    type: String,
    enum: ["member", "moderator"],
    default: "member"
  },
  approved: { type: Boolean, default: false },
  pending: { type: Boolean, default: false },
  invited: { type: Boolean, default: false }
}, { timestamps: true });

schema.index({ user: 1, community: 1 }, { unique: true });

module.exports = mongoose.model("Membership", schema);
