const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const {
  addComment,
  getPostComments,
  editComment,
  deleteComment,
} = require("../controllers/commentController");

const router = express.Router();

// Member 2: Authentication for private community comments
const optionalAuth = (req, res, next) =>
  req.headers.authorization
    ? authMiddleware(req, res, next)
    : next();

router.get("/posts/:postId/comments", optionalAuth, getPostComments);
router.post("/posts/:postId/comments", authMiddleware, addComment);
router.patch("/comments/:id", authMiddleware, editComment);
router.delete("/comments/:id", authMiddleware, deleteComment);

module.exports = router;
