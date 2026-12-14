const router = require("express").Router();
const c = require("../controllers/communityController");
const { requireUser, requireModerator } =
  require("../middleware/communityAuth");

const optional = (req, res, next) =>
  req.headers.authorization ? requireUser(req, res, next) : next();

const run = fn => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

router.get("/", optional, run(c.search));

// Invitations
router.get("/invitations", requireUser, run(c.invitations));
router.post("/:id/invite", requireUser, requireModerator, run(c.invite));
router.post("/:id/invitation", requireUser, run(c.respondInvitation));

router.get("/:name", optional, run(c.view));

router.post("/", requireUser, run(c.create));
router.post("/:id/join", requireUser, run(c.join));
router.delete("/:id/leave", requireUser, run(c.leave));

router.post("/:id/approve",
  requireUser, requireModerator, run(c.approve));

router.post("/request/:name", requireUser, run(c.requestJoin));
router.get("/request/:name", requireUser, run(c.requestStatus));
router.get("/:id/requests", requireUser, requireModerator, run(c.pendingRequests));
router.delete("/:id/requests/:userId", requireUser, requireModerator, run(c.rejectRequest));

// Community members
router.get("/:id/members", requireUser, requireModerator, run(c.getMembers));
router.delete("/:id/members/:userId", requireUser, requireModerator, run(c.removeMember));

router.delete("/:id/posts/:postId",
  requireUser, requireModerator, run(c.removePost));

router.delete("/:id/posts/:postId/comments/:commentId",
  requireUser, requireModerator, run(c.removeComment));

// Error handling
router.use((err, req, res, next) => {
  if (err.code === 11000)
    return res.status(409).json({ message: "Already exists" });

  if (["ValidationError", "CastError"].includes(err.name))
    return res.status(400).json({ message: "Invalid data" });

  res.status(500).json({ message: "Server error" });
});

module.exports = router;
