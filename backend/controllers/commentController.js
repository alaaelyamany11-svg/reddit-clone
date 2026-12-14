const mongoose = require("mongoose");
const Comment = require("../models/Comment");
const Post = require("../models/Post");
const Community = require("../models/Community");
const Membership = require("../models/Membership");
const { buildCommentTree } = require("../utils/buildCommentTree");

// Only send the username of the author, never email or password
const AUTHOR_FIELDS = "username";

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

  // 2. The post must exist
  const post = await Post.findById(postId);
  if (!post) {
    return res.status(404).json({ message: "Post not found" });
  }

  // Check community permissions
  const community = await Community.findById(post.community);
  if (!community) {
    return res.status(404).json({ message: "Community not found" });
  }

  if (community.type !== "Public") {
    const allowed = await Membership.exists({
      user: req.user.id,
      community: community._id,
      $or: [{ role: "moderator" }, { approved: true }]
    });

    if (!allowed) {
      return res.status(403).json({
        message: "Moderator approval is required to comment"
      });
    }
  }

  // 3. If it's a reply, the parent must exist, be on the same post, and not be deleted
  if (parentId) {
    if (!mongoose.isValidObjectId(parentId)) {
      return res.status(400).json({ message: "Invalid parent id" });
    }
    const parent = await Comment.findById(parentId);
    if (!parent || parent.post.toString() !== postId) {
      return res.status(404).json({ message: "Parent comment not found on this post" });
    }
    if (parent.isDeleted) {
      return res.status(400).json({ message: "Cannot reply to a deleted comment" });
    }
  }

  // 4. Save it
  const comment = await Comment.create({
    body: body.trim(),
    author: req.user.id,   // set by Member 1's authMiddleware (from the login token)
    post: postId,
    parent: parentId || null,
  });

  // 5. Send it back with the author's username
  await comment.populate("author", AUTHOR_FIELDS);
  res.status(201).json(comment);
}

// GET /api/posts/:postId/comments
async function getPostComments(req, res) {
  const { postId } = req.params;

  if (!mongoose.isValidObjectId(postId)) {
    return res.status(400).json({ message: "Invalid post id" });
  }

  // Member 2: Private community permissions
  const post = await Post.findById(postId);
  if (!post) return res.sendStatus(404);

  const community = await Community.findById(post.community);
  if (!community) return res.sendStatus(404);

  if (community.type === "Private") {
    const allowed = req.user && await Membership.exists({
      user: req.user.id,
      community: community._id,
      $or: [{ role: "moderator" }, { approved: true }]
    });

    if (!allowed) {
      return res.status(403).json({ message: "This community is private" });
    }
  }

  const comments = await Comment.find({ post: postId })
    .populate("author", AUTHOR_FIELDS)   // replace the author id with { _id, username }
    .sort({ createdAt: 1 })              // oldest first
    .lean();                             // plain JS objects, faster and easy to copy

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
  if (!comment || comment.isDeleted) {
    return res.status(404).json({ message: "Comment not found" });
  }

  // Only the author can edit
  if (comment.author.toString() !== req.user.id) {
    return res.status(403).json({ message: "You can only edit your own comments" });
  }

  comment.body = body.trim();
  await comment.save();
  await comment.populate("author", AUTHOR_FIELDS);

  res.json(comment);
}

// DELETE /api/comments/:id
async function deleteComment(req, res) {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: "Invalid comment id" });
  }

  const comment = await Comment.findById(id);
  if (!comment || comment.isDeleted) {
    return res.status(404).json({ message: "Comment not found" });
  }

  // Only the author can delete (moderators use Member 2's community route)
  if (comment.author.toString() !== req.user.id) {
    return res.status(403).json({ message: "You can only delete your own comments" });
  }

  // Does anyone reply to this comment?
  const hasReplies = await Comment.exists({ parent: comment._id });

  if (hasReplies) {
    // Soft delete: keep it in the thread so replies keep their context
    comment.isDeleted = true;
    comment.body = "[deleted]";
    await comment.save();
  } else {
    // Hard delete: nothing depends on it, remove it completely
    await comment.deleteOne();
  }

  res.json({ message: "Comment deleted", softDeleted: Boolean(hasReplies) });
}

module.exports = { addComment, getPostComments, editComment, deleteComment };
