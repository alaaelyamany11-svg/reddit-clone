const mongoose = require("mongoose");
const Community = require("../models/Community");
const Membership = require("../models/Membership");
const User = require("../models/User");
const Vote = require("../models/Vote");

const approvedRoles = [{ approved: true }, { role: "moderator" }];
const active = { pending: { $ne: true }, invited: { $ne: true } };

function memberFilter(c) {
  return {
    community: c._id, ...active,
    ...(c.type !== "Public" ? { $or: approvedRoles } : {})
  };
}

async function details(c, user) {
  const m = user && await Membership.findOne({ user: user._id, community: c._id });
  const moderator = m?.role === "moderator";
  const approved = moderator || !!m?.approved;

  return {
    ...c.toObject(),
    members: await Membership.countDocuments(memberFilter(c)),
    joined: !!m && !m.pending && !m.invited && (c.type === "Public" || approved),
    moderator, approved, pending: !!m?.pending,
    canPost: !!user && (c.type === "Public" || approved)
  };
}

exports.create = async (req, res) => {
  const { name, description, topic, type } = req.body;
  let c;
  await mongoose.connection.transaction(async session => {
    [c] = await Community.create([{ name, description, topic, type, creator: req.user._id }], { session });
    await Membership.create([{ user: req.user._id, community: c._id, role: "moderator" }], { session });
  });
  res.status(201).json(await details(c, req.user));
};

exports.search = async (req, res) => {
  const q = String(req.query.search || "").toLowerCase().replace(/^r\//, "");
  const ids = req.user ? await Membership.distinct("community", { user: req.user._id, $or: approvedRoles }) : [];
  const list = await Community.find({ $or: [{ type: { $ne: "Private" } }, { _id: { $in: ids } }] });
  res.json(await Promise.all(list.filter(c => c.name.includes(q)).map(c => details(c, req.user))));
};

exports.view = async (req, res) => {
  const c = await Community.findOne({ name: req.params.name.toLowerCase() });
  if (!c) return res.sendStatus(404);
  const data = await details(c, req.user);
  if (c.type === "Private" && !data.approved) return res.sendStatus(403);
  res.json(data);
};

exports.join = async (req, res) => {
  const c = await Community.findById(req.params.id);
  if (!c) return res.sendStatus(404);
  if (c.type !== "Public") return res.status(403).json({ message: "Moderator approval is required to join this community" });
  await Membership.create({ user: req.user._id, community: c._id });
  res.json(await details(c, req.user));
};

exports.leave = async (req, res) => {
  const r = await Membership.deleteOne({ user: req.user._id, community: req.params.id, role: "member", invited: { $ne: true } });
  if (!r.deletedCount) return res.sendStatus(400);
  res.json({ message: "Community left successfully" });
};

exports.approve = async (req, res) => {
  const user = req.body.userId ? await User.findById(req.body.userId) :
    await User.findOne({ username: String(req.body.username || "").trim() });
  if (!user) return res.status(404).json({ message: "User not found" });
  if (!await Community.exists({ _id: req.params.id })) return res.status(404).json({ message: "Community not found" });
  const r = await Membership.updateOne(
    { user: user._id, community: req.params.id, pending: true, role: "member", approved: { $ne: true } },
    { $set: { approved: true, pending: false, invited: false } }
  );
  if (!r.matchedCount) return res.status(404).json({ message: "No pending request" });
  res.json({ message: "Member approved" });
};

// Invitations
exports.invite = async (req, res) => {
  const user = await User.findOne({ username: String(req.body.username || "").trim() });
  const c = await Community.findById(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  if (!c || c.type === "Public") return res.sendStatus(400);

  const filter = { user: user._id, community: c._id };
  const m = await Membership.findOne(filter);
  if (m?.approved || m?.role === "moderator") return res.status(409).json({ message: "Already a member" });
  if (m?.invited) return res.status(409).json({ message: "Invitation already sent" });
  if (m?.pending) return res.status(409).json({ message: "User already requested to join" });

  await Membership.updateOne(
    { ...filter, ...active, approved: { $ne: true }, role: { $ne: "moderator" } },
    { $set: { invited: true, pending: false, approved: false }, $setOnInsert: { role: "member" } },
    { upsert: true }
  );
  res.json({ message: "Invitation sent" });
};

exports.invitations = async (req, res) => {
  const list = await Membership.find({ user: req.user._id, invited: true, approved: { $ne: true }, role: "member" }).populate("community", "name type");
  res.json(list.filter(m => m.community).map(m => m.community));
};

exports.respondInvitation = async (req, res) => {
  const { accept } = req.body;
  if (typeof accept !== "boolean") return res.sendStatus(400);
  const filter = { user: req.user._id, community: req.params.id, invited: true, approved: { $ne: true }, role: "member" };
  const r = accept
    ? await Membership.updateOne(filter, { $set: { approved: true, invited: false, pending: false } })
    : await Membership.deleteOne(filter);
  if (!(r.matchedCount || r.deletedCount)) return res.status(404).json({ message: "Invitation not found" });
  res.json({ message: accept ? "Invitation accepted" : "Invitation declined" });
};

// Join requests
exports.requestJoin = async (req, res) => {
  const c = await Community.findOne({ name: req.params.name.toLowerCase() });
  if (!c || c.type === "Public") return res.status(404).json({ message: "Community not available for requests" });
  const filter = { user: req.user._id, community: c._id };
  const m = await Membership.findOne(filter);
  if (m?.approved || m?.role === "moderator") return res.status(409).json({ message: "Already a member" });
  if (m?.invited) return res.status(409).json({ message: "Check your community invitations" });
  await Membership.updateOne(
    { ...filter, approved: { $ne: true }, role: { $ne: "moderator" }, invited: { $ne: true } },
    { $set: { pending: true }, $setOnInsert: { role: "member", approved: false } },
    { upsert: true }
  );
  res.json({ message: "Request sent successfully" });
};

exports.requestStatus = async (req, res) => {
  const c = await Community.findOne({ name: req.params.name.toLowerCase() });
  res.json({ pending: !!(c && await Membership.exists({ community: c._id, user: req.user._id, pending: true, approved: { $ne: true } })) });
};

exports.pendingRequests = async (req, res) => {
  const list = await Membership.find({ community: req.params.id, pending: true, approved: { $ne: true } }).populate("user", "username");
  res.json(list.filter(m => m.user).map(m => ({ _id: m.user._id, username: m.user.username })));
};

exports.rejectRequest = async (req, res) => {
  const r = await Membership.deleteOne({ community: req.params.id, user: req.params.userId, pending: true, approved: { $ne: true }, role: "member" });
  if (!r.deletedCount) return res.sendStatus(404);
  res.json({ message: "Request rejected" });
};

// Members management
exports.getMembers = async (req, res) => {
  const c = await Community.findById(req.params.id);
  if (!c) return res.sendStatus(404);
  const list = await Membership.find(memberFilter(c)).populate("user", "username");
  res.json(list.filter(m => m.user).map(m => ({ _id: m.user._id, username: m.user.username, role: m.role })));
};

exports.removeMember = async (req, res) => {
  const c = await Community.findById(req.params.id);
  if (!c) return res.sendStatus(404);
  if ([String(c.creator), String(req.user._id)].includes(req.params.userId))
    return res.status(403).json({ message: "Cannot remove moderator" });
  const r = await Membership.deleteOne({ ...memberFilter(c), user: req.params.userId, role: "member" });
  if (!r.deletedCount) return res.status(404).json({ message: "Member not found" });
  res.json({ message: "Member removed successfully" });
};

// Moderation
exports.removePost = async (req, res) => {
  const { Post, Comment } = mongoose.models;
  if (!Post?.schema.path("community") || !Comment?.schema.path("post")) return res.sendStatus(501);
  let post;
  await mongoose.connection.transaction(async session => {
    post = await Post.findOneAndDelete({ _id: req.params.postId, community: req.params.id }, { session });
    if (post) await Comment.deleteMany({ post: post._id }, { session });
    if (post) await Vote.deleteMany({ post: post._id }, { session });
  });
  if (!post) return res.sendStatus(404);
  res.json({ message: "Post removed" });
};

exports.removeComment = async (req, res) => {
  const { Post, Comment } = mongoose.models;
  if (!Post?.schema.path("community") || !Comment?.schema.path("post") || !Comment.schema.path("body") || !Comment.schema.path("isDeleted")) return res.sendStatus(501);
  const post = await Post.findOne({ _id: req.params.postId, community: req.params.id });
  if (!post) return res.sendStatus(404);
  const comment = await Comment.findOneAndUpdate({ _id: req.params.commentId, post: post._id }, { isDeleted: true, body: "[removed by moderator]" });
  if (!comment) return res.sendStatus(404);
  res.json({ message: "Comment removed" });
};
