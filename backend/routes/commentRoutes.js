const express = require("express");
const { requireAuth } = require("../middleware/mockAuth");
const { addComment } = require("../controllers/commentController");

const router = express.Router();

router.post("/posts/:postId/comments", requireAuth, addComment);

module.exports = router;