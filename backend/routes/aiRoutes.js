const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { summarizePost, askAboutPost } = require("../controllers/aiController");

const router = express.Router();

router.post("/summarize", authMiddleware, summarizePost);
router.post("/posts/:postId/ask", authMiddleware, askAboutPost);

module.exports = router;
