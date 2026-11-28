const mongoose = require("mongoose");
const Comment = require("../models/Comment");
const { buildCommentTree } = require("../utils/buildCommentTree");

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

// GET /api/posts/:postId/comments
async function getPostComments(req, res) {
  const { postId } = req.params;

  if (!mongoose.isValidObjectId(postId)) {
    return res.status(400).json({ message: "Invalid post id" });
  }

  const comments = await Comment.find({ post: postId })
    .sort({ createdAt: 1 })   // oldest first
    .lean();                  // plain JS objects, faster and easy to copy

  const tree = buildCommentTree(comments);
  res.json({ count: comments.length, comments: tree });
}

// PATCH /api/comments/:id
// body: { body: "new text" }
async function editComment(req, res) {
  const { id } = req.params;
  const { body } = req.body || {};

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: "Invalid comment id" });
  }
  if (!body || !body.trim()) {
    return res.status(400).json({ message: "Comment cannot be empty" });
  }

  const comment = await Comment.findById(id);
  if (!comment) {
    return res.status(404).json({ message: "Comment not found" });
  }

  // Only the author can edit
  if (comment.author.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: "You can only edit your own comments" });
  }

  comment.body = body.trim();
  await comment.save();

  res.json(comment);
}

module.exports = { addComment, getPostComments, editComment };