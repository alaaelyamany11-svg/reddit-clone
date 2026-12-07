const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    body: {
      type: String,
      required: true,   // can't save a comment without text
      trim: true,       // removes spaces at the start and end
      maxlength: 10000,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    post: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Post',
      required: true,
    },
    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Comment',   // a comment points to another comment
      default: null,    // null = top-level comment
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }  // adds createdAt and updatedAt automatically
);

// Speeds up "get all comments of this post", which we'll do constantly
commentSchema.index({ post: 1, createdAt: 1 });

module.exports = mongoose.model('Comment', commentSchema);