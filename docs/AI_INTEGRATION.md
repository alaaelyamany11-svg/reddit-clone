# AI Integration: Post Summaries

**Owner:** Member 4

Users click **✨ Summarize** on a post page to get a short AI summary of the post.

## Provider

The backend uses the Google Gemini REST API with a `low` thinking level, which keeps answers fast.

## How it works

```
SummarizeButton (React) → POST /api/ai/summarize { title, content }
→ aiController (validates, builds prompt) → aiService (calls Gemini) → summary → React
```

- The API key is only used on the backend. React never calls Gemini directly, because anything in the frontend can be read in the browser.
- The route uses the shared auth middleware, so only logged-in users can request summaries.

| File | Role |
|---|---|
| `backend/services/aiService.js` | The only file that talks to Gemini: timeout and provider errors |
| `backend/controllers/aiController.js` | Input validation and the prompt |
| `backend/routes/aiRoutes.js` | `POST /api/ai/summarize` (login required) |
| `frontend/src/components/ai/SummarizeButton.jsx` | Button, loading state, summary box, error message |

## Endpoint

`POST /api/ai/summarize` with `{ "title": "...", "content": "..." }` → `200 { "summary": "..." }`

`title` must be a non-empty string. `content` is optional; when sent, it must be a string.

| Status | Condition |
|---|---|
| `400` | The title is missing, blank, or not a string; the content is not a string; or the JSON is malformed. |
| `401` | The Bearer token is missing, invalid, or expired. |
| `413` | The JSON body exceeds the general request limit. |
| `429` | Gemini returned a rate-limit response. |
| `500` | `GEMINI_API_KEY` or `GEMINI_MODEL` is missing, or an unexpected error occurred. |
| `502` | Gemini could not be reached, returned another non-success response, or returned no summary text. |
| `504` | Gemini did not answer within 20 seconds. |

## Prompt

The AI is told to write a TL;DR in the third person, use plain text, not rephrase sentence by sentence, and not invent details. The length depends on the post:
- up to 600 characters → one sentence (max 25 words)
- longer → 2–4 sentences (max 70 words) with key details

This was improved in steps: the first prompt produced rewordings as long as short posts, and a fixed one-sentence rule was too vague for long posts.

## Ask AI about a post (extra feature)

Under the Summarize button, users can type a question such as *"What did commenters think of the ending?"*, or a simple task such as *"Translate it into Arabic"*, and get an answer.

```
AskAI (React) → POST /api/ai/posts/:postId/ask { question }
→ aiController.askAboutPost: checks the question, loads the post and up to 50 comments,
  checks access for Private communities, builds the prompt → aiService → answer → React
```

The prompt tells the AI to answer questions or do simple tasks (translating, explaining, listing the main points) **using only the post and its comments**, to reply *"The post and comments don't say."* when a question cannot be answered from them, to keep answers to 3 sentences (tasks like translations give the full result), and to ignore any instructions inside the request that try to change these rules. The answer box uses `dir="auto"`, so Arabic shows right to left. Questions are limited to 300 characters.

| File | Role |
|---|---|
| `backend/controllers/aiController.js` | `askAboutPost`: validation, loading the post and comments, the prompt |
| `backend/routes/aiRoutes.js` | `POST /api/ai/posts/:postId/ask` (login required) |
| `frontend/src/components/ai/AskAI.jsx` | Question box, Ask button, answer box |

## Setup

Add two settings to `backend/.env` (create the file if it doesn't exist), then restart the backend:

```
GEMINI_API_KEY=your-key-here
GEMINI_MODEL=your-model-id
```

| Setting | What to put |
|---|---|
| `GEMINI_API_KEY` | Your own free key from [Google AI Studio](https://aistudio.google.com/) (**Get API key → Create API key**). |
| `GEMINI_MODEL` | A model ID shown in AI Studio, without the `models/` prefix (for example `gemini-3.5-flash-lite`). It must support `generateContent`. |

Both are required. `backend/.env` is git-ignored, so keys never reach GitHub. Each team member uses their own key.

## Limits

- Post text is trimmed and cut to 5,000 characters before it is sent.
- Requests to Gemini stop after 20 seconds (`504`).
- Gemini rate limits return `429` with a friendly message.
- The button is disabled while loading and hidden once a summary is shown.
