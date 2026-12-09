const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const {
  addComment,
  getPostComments,
  editComment,
  deleteComment,
} = require("../controllers/commentController");

const router = express.Router();

router.get("/posts/:postId/comments", getPostComments);
router.post("/posts/:postId/comments", authMiddleware, addComment);
router.patch("/comments/:id", authMiddleware, editComment);
router.delete("/comments/:id", authMiddleware, deleteComment);

module.exports = router;