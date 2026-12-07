const express = require("express");
const { summarizePost } = require("../controllers/aiController");

const router = express.Router();

router.post("/summarize", summarizePost);

module.exports = router;