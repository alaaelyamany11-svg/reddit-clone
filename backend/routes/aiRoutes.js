const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { summarizePost } = require("../controllers/aiController");

const router = express.Router();


router.post("/summarize", authMiddleware, summarizePost);

module.exports = router;
