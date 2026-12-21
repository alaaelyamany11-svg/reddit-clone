const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema(
  {
    body: { type: String, required: true, trim: true, maxlength: 10000 },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
    // null for a top-level comment, the parent comment's id for a reply
    parent: { type: mongoose.Schema.Types.ObjectId, ref: "Comment", default: null },
    isDeleted: { type: Boolean, default: false },
  },
  // Add timestamps for createdAt and updatedAt
  { timestamps: true }
);

// Makes loading a post's comments fast 
commentSchema.index({ post: 1, createdAt: 1 });

module.exports = mongoose.model("Comment", commentSchema);
