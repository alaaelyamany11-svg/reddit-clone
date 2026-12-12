const mongoose = require("mongoose");
const Community = require("../models/Community");
const Membership = require("../models/Membership");
const User = require("../models/User");

// Community information
async function details(c, user) {
  const m = user && await Membership.findOne({
    user: user._id,
    community: c._id
  });

  return {
    ...c.toObject(),
    members: await Membership.countDocuments({ community: c._id }),
    joined: !!m,
    moderator: m?.role === "moderator"
  };
}

// Create
exports.create = async (req, res) => {
  const { name, description, topic, type } = req.body;
  let c;

  await mongoose.connection.transaction(async session => {
    [c] = await Community.create([{
      name, description, topic, type,
      creator: req.user._id
    }], { session });

    await Membership.create([{
      user: req.user._id,
      community: c._id,
      role: "moderator"
    }], { session });
  });

  res.status(201).json(await details(c, req.user));
};

// Search
exports.search = async (req, res) => {
  const q = String(req.query.search || "")
    .toLowerCase().replace(/^r\//, "");

  const joined = req.user
    ? await Membership.find({ user: req.user._id }).distinct("community")
    : [];

  const communities = await Community.find({
    $or: [
      { type: { $ne: "Private" } },
      { _id: { $in: joined } }
    ]
  });

  res.json(await Promise.all(
    communities.filter(c => c.name.includes(q))
      .map(c => details(c, req.user))
  ));
};

// View
exports.view = async (req, res) => {
  const c = await Community.findOne({
    name: req.params.name.toLowerCase()
  });

  if (!c) return res.sendStatus(404);

  const data = await details(c, req.user);

  if (c.type === "Private" && !data.joined)
    return res.sendStatus(403);

  res.json(data);
};

// Join
exports.join = async (req, res) => {
  const c = await Community.findById(req.params.id);

  if (!c) return res.sendStatus(404);
  if (c.type === "Private") return res.sendStatus(403);

  await Membership.create({
    user: req.user._id,
    community: c._id
  });

  res.json(await details(c, req.user));
};

// Leave
exports.leave = async (req, res) => {
  const result = await Membership.deleteOne({
    user: req.user._id,
    community: req.params.id,
    role: "member"
  });

  if (!result.deletedCount) return res.sendStatus(400);

  res.json({ message: "Community left successfully" });
};

// Approve member
exports.approve = async (req, res) => {
  const user = await User.findById(req.body.userId);
  const community = await Community.findById(req.params.id);

  if (!user || !community) return res.sendStatus(404);

  await Membership.updateOne({
    user: user._id,
    community: community._id
  }, {
    $setOnInsert: { role: "member" }
  }, { upsert: true });

  res.json({ message: "Member approved" });
};

// Remove post
exports.removePost = async (req, res) => {
  const { Post, Comment } = mongoose.models;

  if (!Post || !Comment ||
      !Post.schema.path("community") ||
      !Comment.schema.path("post"))
    return res.sendStatus(501);

  let post;

  await mongoose.connection.transaction(async session => {
    post = await Post.findOneAndDelete({
      _id: req.params.postId,
      community: req.params.id
    }, { session });

    if (post)
      await Comment.deleteMany({ post: post._id }, { session });
  });

  if (!post) return res.sendStatus(404);

  res.json({ message: "Post removed" });
};

// Remove comment
exports.removeComment = async (req, res) => {
  const { Post, Comment } = mongoose.models;

  if (!Post || !Comment ||
      !Post.schema.path("community") ||
      !Comment.schema.path("post") ||
      !Comment.schema.path("body") ||
      !Comment.schema.path("isDeleted"))
    return res.sendStatus(501);

  const post = await Post.findOne({
    _id: req.params.postId,
    community: req.params.id
  });

  if (!post) return res.sendStatus(404);

  const comment = await Comment.findOneAndUpdate({
    _id: req.params.commentId,
    post: post._id
  }, {
    isDeleted: true,
    body: "[removed by moderator]"
  });

  if (!comment) return res.sendStatus(404);

  res.json({ message: "Comment removed" });
};
