const mongoose = require("mongoose");
const Comment = require("../models/Comment");
const Post = require("../models/Post");
const Community = require("../models/Community");
const Membership = require("../models/Membership");
const { buildCommentTree } = require("../utils/buildCommentTree");

// Only the username is sent, never the email or password
const AUTHOR_FIELDS = "username";

function isValidText(value) {
  return typeof value === "string" && value.trim() !== "";
}

// Approved members and moderators of the community
function isMember(userId, communityId) {
  return Membership.exists({ user: userId, community: communityId, $or: [{ role: "moderator" }, { approved: true }] });
}

// POST /api/posts/:postId/comments   body: { body, parentId? }
async function addComment(req, res) {
  const { postId } = req.params;
  const { body, parentId } = req.body || {};

  if (!mongoose.isValidObjectId(postId)) return res.status(400).json({ message: "Invalid post id" });
  if (!isValidText(body)) return res.status(400).json({ message: "Comment cannot be empty" });
  if (parentId && (typeof parentId !== "string" || !mongoose.isValidObjectId(parentId))) {
    return res.status(400).json({ message: "Invalid parent id" });
  }

  // Only the community is needed, not the post's media
  const post = await Post.findById(postId).select("community").lean();
  if (!post) return res.status(404).json({ message: "Post not found" });

  const community = await Community.findById(post.community);
  if (!community) return res.status(404).json({ message: "Community not found" });

  // Restricted and Private communities: only members can comment
  if (community.type !== "Public" && !(await isMember(req.user.id, community._id))) {
    return res.status(403).json({ message: "Moderator approval is required to comment" });
  }

  if (parentId) {
    const parent = await Comment.findById(parentId);
    if (!parent || parent.post.toString() !== postId) return res.status(404).json({ message: "Parent comment not found on this post" });
    if (parent.isDeleted) return res.status(400).json({ message: "Cannot reply to a deleted comment" });
  }

  const comment = await Comment.create({ body: body.trim(), author: req.user.id, post: postId, parent: parentId || null });
  await comment.populate("author", AUTHOR_FIELDS);
  res.status(201).json(comment);
}

// GET /api/posts/:postId/comments
async function getPostComments(req, res) {
  const { postId } = req.params;
  if (!mongoose.isValidObjectId(postId)) return res.status(400).json({ message: "Invalid post id" });

  // Only the community is needed, not the post's media
  const post = await Post.findById(postId).select("community").lean();
  if (!post) return res.status(404).json({ message: "Post not found" });

  const community = await Community.findById(post.community);
  if (!community) return res.status(404).json({ message: "Community not found" });

  // Private communities: only members can read
  if (community.type === "Private") {
    const allowed = req.user && (await isMember(req.user.id, community._id));
    if (!allowed) return res.status(403).json({ message: "This community is private" });
  }

  const comments = await Comment.find({ post: postId }).populate("author", AUTHOR_FIELDS).sort({ createdAt: 1 }).lean();

  // Tells the frontend which comments belong to the logged-in user
  comments.forEach((comment) => { comment.isMine = String(comment.author?._id) === req.user?.id; });

  // Same as the feed: [deleted] placeholders are not counted
  const count = comments.filter((comment) => !comment.isDeleted).length;
  res.json({ count, comments: buildCommentTree(comments) });
}

// PATCH /api/comments/:id   body: { body }
async function editComment(req, res) {
  const { id } = req.params;
  const { body } = req.body || {};

  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: "Invalid comment id" });
  if (!isValidText(body)) return res.status(400).json({ message: "Comment cannot be empty" });

  const comment = await Comment.findById(id);
  if (!comment || comment.isDeleted) return res.status(404).json({ message: "Comment not found" });
  if (comment.author.toString() !== req.user.id) return res.status(403).json({ message: "You can only edit your own comments" });

  comment.body = body.trim();
  await comment.save();
  await comment.populate("author", AUTHOR_FIELDS);
  res.json(comment);
}

// DELETE /api/comments/:id
async function deleteComment(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: "Invalid comment id" });

  const comment = await Comment.findById(id);
  if (!comment || comment.isDeleted) return res.status(404).json({ message: "Comment not found" });
  if (comment.author.toString() !== req.user.id) return res.status(403).json({ message: "You can only delete your own comments" });

  const hasReplies = await Comment.exists({ parent: comment._id });

  // With replies: keep a [deleted] placeholder so the replies keep their place
  if (hasReplies) {
    comment.isDeleted = true;
    comment.body = "[deleted]";
    await comment.save();
  } else {
    await comment.deleteOne();
  }

  res.json({ message: "Comment deleted", softDeleted: Boolean(hasReplies) });
}

module.exports = { addComment, getPostComments, editComment, deleteComment };
