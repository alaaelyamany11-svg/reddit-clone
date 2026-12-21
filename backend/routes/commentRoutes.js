const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { addComment, getPostComments, editComment, deleteComment } = require("../controllers/commentController");

const router = express.Router();

// Reading is open to guests; a token is only checked if one is sent (needed for private communities)
const optionalAuth = (req, res, next) => (req.headers.authorization ? authMiddleware(req, res, next) : next());

router.get("/posts/:postId/comments", optionalAuth, getPostComments);
router.post("/posts/:postId/comments", authMiddleware, addComment);
router.patch("/comments/:id", authMiddleware, editComment);
router.delete("/comments/:id", authMiddleware, deleteComment);

module.exports = router;
