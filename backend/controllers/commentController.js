const mongoose = require("mongoose");
const Comment = require("../models/Comment");

// POST /api/posts/:postId/comments
// body: { body: "text", parentId: "optional comment id" }
async function addComment(req, res) {
  const { postId } = req.params;
  const { body, parentId } = req.body || {};

  // 1. Validate the input
  if (!mongoose.isValidObjectId(postId)) {
    return res.status(400).json({ message: "Invalid post id" });
  }
  if (!body || !body.trim()) {
    return res.status(400).json({ message: "Comment cannot be empty" });
  }

  // 2. If it's a reply, make sure the parent exists and is on the same post
  if (parentId) {
    if (!mongoose.isValidObjectId(parentId)) {
      return res.status(400).json({ message: "Invalid parent id" });
    }
    const parent = await Comment.findById(parentId);
    if (!parent || parent.post.toString() !== postId) {
      return res.status(404).json({ message: "Parent comment not found on this post" });
    }
  }

  // 3. Save it
  const comment = await Comment.create({
    body: body.trim(),
    author: req.user._id,   // set by the requireAuth middleware
    post: postId,
    parent: parentId || null,
  });

  // 4. Send it back
  res.status(201).json(comment);
}

module.exports = { addComment };