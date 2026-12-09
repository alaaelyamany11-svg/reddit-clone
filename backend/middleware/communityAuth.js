const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Membership = require("../models/Membership");

async function requireUser(req, res, next) {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    const { id } = jwt.verify(token, process.env.JWT_SECRET);

    req.user = await User.findById(id);

    if (!req.user) return res.sendStatus(401);
    next();
  } catch {
    res.sendStatus(401);
  }
}

async function requireModerator(req, res, next) {
  try {
    const mod = await Membership.exists({
      user: req.user._id,
      community: req.params.id,
      role: "moderator"
    });

    if (!mod) return res.sendStatus(403);
    next();
  } catch {
    res.sendStatus(400);
  }
}

module.exports = { requireUser, requireModerator };