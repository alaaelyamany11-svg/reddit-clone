const { generateText } = require("../services/aiService");

const MAX_LENGTH = 5000; // don't send huge posts to the AI

// POST /api/ai/summarize
// body: { title: "...", content: "..." }
async function summarizePost(req, res) {
  const { title, content } = req.body || {};

  // 1. Validate the input
  if (!title || !title.trim()) {
    return res.status(400).json({ message: "Post title is required" });
  }

  const postText = (content || "").trim().slice(0, MAX_LENGTH);
// Longer posts get a longer summary
  const isLongPost = postText.length > 600;
  const lengthRule = isLongPost
    ? "Write 2 to 4 sentences (at most 70 words) covering the main point and the key details."
    : "Write ONE sentence of at most 25 words.";

  // 2. Build the prompt (the instructions for the AI)
  const prompt = [
    "You write a TL;DR for Reddit posts: the main point in as few words as possible.",
    lengthRule,
    "Do not rephrase the post sentence by sentence; state only its main point and key details",
    "Plain text only: no markdown, no labels like 'TL;DR:' or 'Summary:'.",
    "Only use information from the post. Do not invent details.",
    "Write in the third person, describing what the author says or asks.",
    "",
    `Title: ${title.trim()}`,
    `Post: ${postText || "(no text, title only)"}`,
  ].join("\n");

  // 3. Ask the AI and send back the result
  try {
    const summary = await generateText(prompt);
    res.json({ summary });
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
}

module.exports = { summarizePost };