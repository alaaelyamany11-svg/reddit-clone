# AI Integration: Post Summaries

**Owner:** Member 4

Users click **✨ Summarize** on a post page to get a short AI summary of the post.

## Provider

The backend uses the Google Gemini REST API. `GEMINI_MODEL` selects the model. Choose one available to your API key that supports `generateContent` and the request’s `low` thinking setting.

## How it works

```
SummarizeButton (React) → POST /api/ai/summarize { title, content }
→ aiController (validates, builds prompt) → aiService (calls Gemini) → summary → React
```

The backend calls Gemini and keeps the API key server-side.

The route is protected by the shared auth middleware, so only logged-in users can request summaries.

| File | Role |
|---|---|
| `backend/services/aiService.js` | Only file that talks to Gemini (provider error handling) |
| `backend/controllers/aiController.js` | Validation + prompt |
| `backend/routes/aiRoutes.js` | `POST /api/ai/summarize` |
| `frontend/src/components/ai/SummarizeButton.jsx` | Button, loading state, summary box |

## Endpoint

`POST /api/ai/summarize` with `{ "title": "...", "content": "..." }` → `200 { "summary": "..." }`

| Status | Condition |
|---|---|
| `400` | The title is missing or blank, or the request JSON is malformed. |
| `401` | The Bearer token is missing, invalid, or expired. |
| `413` | The JSON body exceeds the general request limit. |
| `429` | Gemini returned a rate-limit response. |
| `500` | Gemini configuration is missing or an unexpected error occurred. |
| `502` | Gemini returned another non-success HTTP response or no usable summary text. |

## Prompt

The AI is told to write a TL;DR in the third person, use plain text, not rephrase sentence by sentence, and not invent details. The length depends on the post:
- up to 600 characters → one sentence (max 25 words)
- longer → 2–4 sentences (max 70 words) with key details

This was improved in steps: the first prompt produced rewordings as long as short posts, and a fixed one-sentence rule was too vague for long posts.

## Setup and security

Create `backend/.env` manually, or open it if it already contains backend settings. Get a key from [Google AI Studio](https://aistudio.google.com/) and add these settings with your own values.
```
GEMINI_API_KEY=your-key-here
GEMINI_MODEL=your_gemini_model_id
```
`GEMINI_API_KEY` authenticates backend requests to Gemini. `GEMINI_MODEL` takes a compatible model ID without the `models/` prefix. Both are required. Restart the backend after editing the file. Keep `backend/.env` out of version control and use your own API key.

## Limits

The backend trims post text and uses up to 5,000 characters. Gemini rate limits return `429` with a user-facing message. The button is disabled while loading and hidden once a summary is shown.
