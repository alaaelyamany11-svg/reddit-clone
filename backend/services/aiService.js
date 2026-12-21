const BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const TIMEOUT_MS = 20000;

function aiError(message, status) {
  const err = new Error(message);
  err.status = status;
  return err;
}

async function generateText(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!apiKey || !model) throw aiError("AI is not configured on the server", 500);

  let res;
  try {
    res = await fetch(`${BASE_URL}/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { thinkingConfig: { thinkingLevel: "low" } },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    if (err.name === "TimeoutError") throw aiError("The AI took too long to answer. Try again.", 504);
    throw aiError("Could not reach the AI service.", 502);
  }

  if (!res.ok) {
    console.error("Gemini error:", res.status, await res.text());
    if (res.status === 429) throw aiError("Too many requests to the AI. Try again in a minute.", 429);
    throw aiError("The AI service failed. Try again later.", 502);
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text).join("") || "";
  if (!text.trim()) throw aiError("The AI returned an empty answer.", 502);

  return text.trim();
}

module.exports = { generateText };
