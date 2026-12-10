# AI Integration: Post Summaries

**Owner:** Member 4

Users click **✨ Summarize** on a post page to get a short AI summary of the post.

## Provider

- **Google Gemini API**, model `gemini-4-hydrogen` (set in `.env`), thinking level `low` for speed.
- Chosen because it has a free tier with no credit card and a simple REST API.

## How it works

```
SummarizeButton (React) → POST /api/ai/summarize { title, content }
→ aiController (validates, builds prompt) → aiService (calls Gemini) → summary → React
```

React never calls Gemini directly: the API key would be visible in the browser. The key is only used on the backend.

React never calls Gemini directly: the API key would be visible in the browser. The key is only used on the backend.

The route is protected by the shared auth middleware, so only logged-in users can request summaries.

| File | Role |
|---|---|
| `backend/services/aiService.js` | Only file that talks to Gemini (timeout, error handling) |
| `backend/controllers/aiController.js` | Validation + prompt |
| `backend/routes/aiRoutes.js` | `POST /api/ai/summarize` |
| `frontend/src/components/ai/SummarizeButton.jsx` | Button, loading state, summary box |

## Endpoint

`POST /api/ai/summarize` with `{ "title": "...", "content": "..." }` → `200 { "summary": "..." }`

Errors: `400` missing title · `401` not logged in · `429` too many requests · `500` AI not configured · `502` AI failed · `504` AI took over 20 s

## Prompt

The AI is told to write a TL;DR in the third person, use plain text, not rephrase sentence by sentence, and not invent details. The length depends on the post:
- up to 600 characters → one sentence (max 25 words)
- longer → 2–4 sentences (max 70 words) with key details

This was improved in steps: the first prompt produced rewordings as long as short posts, and a fixed one-sentence rule was too vague for long posts.

## Setup and security

Copy `backend/.env.example` to `backend/.env` and add your own free key from https://aistudio.google.com:
```
GEMINI_API_KEY=your-key-here
GEMINI_MODEL=gemini-4-hydrogen
```
`.env` is git-ignored, so keys never reach GitHub. Each team member uses their own key.

## Limits

20-second timeout · post text cut to 5000 characters · free-tier rate limits return a friendly `429` message · the button is disabled while loading and hidden once a summary is shown.