const mongoose = require("mongoose");
const Comment = require("../models/Comment");
const Post = require("../models/Post");
const Community = require("../models/Community");
const Membership = require("../models/Membership");
const { buildCommentTree } = require("../utils/buildCommentTree");


const AUTHOR_FIELDS = "username";

async function addComment(req, res) {
  const { postId } = req.params;
  const { body, parentId } = req.body || {};


  if (!mongoose.isValidObjectId(postId)) {
    return res.status(400).json({ message: "Invalid post id" });
  }
  if (!body || !body.trim()) {
    return res.status(400).json({ message: "Comment cannot be empty" });
  }

  const post = await Post.findById(postId);
  if (!post) {
    return res.status(404).json({ message: "Post not found" });
  }

 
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

 
  const comment = await Comment.create({
    body: body.trim(),
    author: req.user.id,   
    post: postId,
    parent: parentId || null,
  });

 
  await comment.populate("author", AUTHOR_FIELDS);
  res.status(201).json(comment);
}


async function getPostComments(req, res) {
  const { postId } = req.params;

  if (!mongoose.isValidObjectId(postId)) {
    return res.status(400).json({ message: "Invalid post id" });
  }

  const comments = await Comment.find({ post: postId })
    .populate("author", AUTHOR_FIELDS)  
    .sort({ createdAt: 1 })              
    .lean();                            

  const tree = buildCommentTree(comments);
  res.json({ count: comments.length, comments: tree });
}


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

  
  if (comment.author.toString() !== req.user.id) {
    return res.status(403).json({ message: "You can only edit your own comments" });
  }

  comment.body = body.trim();
  await comment.save();
  await comment.populate("author", AUTHOR_FIELDS);

  res.json(comment);
}


async function deleteComment(req, res) {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: "Invalid comment id" });
  }

  const comment = await Comment.findById(id);
  if (!comment || comment.isDeleted) {
    return res.status(404).json({ message: "Comment not found" });
  }

  
  if (comment.author.toString() !== req.user.id) {
    return res.status(403).json({ message: "You can only delete your own comments" });
  }

  const hasReplies = await Comment.exists({ parent: comment._id });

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
