const express = require("express");
const { requireAuth } = require("../middleware/mockAuth");
const { addComment, getPostComments } = require("../controllers/commentController");   
const router = express.Router();

router.get("/posts/:postId/comments", getPostComments);                  
router.post("/posts/:postId/comments", requireAuth, addComment);

module.exports = router;