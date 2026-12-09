const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { summarizePost } = require("../controllers/aiController");

const router = express.Router();

// Login required, so only real users use the AI quota
router.post("/summarize", authMiddleware, summarizePost);

module.exports = router;