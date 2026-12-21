# Reddit Clone API Reference

This document describes the Express API implemented in `backend/`. It is based on the current route, controller, and middleware code.

## Base URL and conventions

- Local base URL: `http://localhost:5000`
- API prefix: `/api`
- Send JSON request bodies with `Content-Type: application/json`.
- Protected routes require `Authorization: Bearer <token>`. Obtain a token from a login endpoint. Tokens expire after one day.
- Routes marked **Optional auth** accept requests without a token; when a valid token is supplied, responses may include the caller's vote or membership details.
- IDs are MongoDB ObjectIds unless stated otherwise.

The server accepts JSON bodies up to 100 KB for general routes, 2 MB for `/api/auth/profile`, and 12 MB for `/api/posts`. The larger limits support Base64 profile images and post media. Oversized requests return `413`.

## Authentication and profiles

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Create an account. |
| `POST` | `/api/auth/login` | Public | Log in with email or username and password. |
| `POST` | `/api/auth/google` | Public | Verify a Google ID credential and log in or create an account. |
| `GET` | `/api/auth/profile` | Required | Get the current user's profile. |
| `PUT` | `/api/auth/profile` | Required | Update the current user's profile fields. |
| `GET` | `/api/auth/search?username=<text>` | Required | Search usernames; returns at most 20 matches. |
| `GET` | `/api/auth/users/:id` | Required | Get a public user profile by ID. |

### Request examples

Register:

```json
{
  "username": "reader_1",
  "email": "reader@example.com",
  "password": "at-least-six-characters"
}
```

Login:

```json
{
  "email": "reader@example.com",
  "password": "at-least-six-characters"
}
```

Google login:

```json
{ "credential": "<Google ID token>" }
```

Successful login returns `200` with `{ "message", "token" }`. Registration returns `201` with a message. Registration conflicts return `409`; invalid credentials return `401`.

Profile update accepts string fields: `username`, `bio`, `displayName`, `avatar`, `profileImage`, `bannerColor`, `gender`, and `website`. `username` is required. `bannerColor` must be a six-digit hex color; `website`, when set, must be an HTTP(S) URL. `avatar` must be one of the supported preset emoji or empty. `profileImage` may be an empty string or a Base64 JPEG, PNG, or WebP data URL. The decoded image can be up to 1 MiB (1,048,576 bytes). The complete JSON request is subject to the separate 2 MB request limit. A profile response omits password and Google ID values.

User search returns an array with `username`, `displayName`, `bio`, `avatar`, and `profileImage`. Public profile lookup also includes `bannerColor`.

## Posts and voting

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/posts` | Optional | List visible posts with pagination and sorting. |
| `POST` | `/api/posts` | Required | Create a post in a community the user can contribute to. |
| `GET` | `/api/posts/:id` | Optional | Get one visible post. |
| `PUT` | `/api/posts/:id` | Required | Edit the caller's own post. |
| `DELETE` | `/api/posts/:id` | Required | Delete a post as its owner, community creator, or moderator. |
| `POST` | `/api/posts/:id/vote` | Required | Upvote, downvote, or change the caller's vote. |
| `DELETE` | `/api/posts/:id/vote` | Required | Remove the caller's vote. |

### List posts

Query parameters:

- `page`: page number, default `1`.
- `limit`: items per page, default `10`, maximum `50`.
- `sort`: `new` (default) or `top`.
- `communityId` or `community`: optional community ID filter.

The response has `{ "posts", "currentPage", "totalPages", "totalPosts" }`. Each post includes populated author and community names, `commentCount`, and `userVote` (`1`, `-1`, or `0`). Public and Restricted community posts can be viewed without joining; Private posts are only visible to approved members and moderators.

### Create and edit posts

Create body:

```json
{
  "title": "A post title",
  "content": "Post text (may be empty when media is attached)",
  "communityId": "<community ObjectId>",
  "media": []
}
```

A post needs a non-empty title and either text or media. Editing requires `title`; `content` is optional (omitting it keeps the existing text, while an empty string clears it). `removedMedia` is an array of existing media filenames to remove. `media` contains newly added files.

A media item has `{ "url", "filename" }`. New media `url` values must be Base64 data URLs for JPEG, PNG, GIF, WebP, MP4, WebM, or QuickTime. The server infers whether each item is an image or video. Limits are 5 total media items per post, 2 MB per new file, and 8 MB total media data. Existing retained media counts toward the five-item limit.

Create returns `201` with `{ "message", "post" }`. Edit returns `200` with the same shape. A post must retain text or at least one media item after an edit.

### Vote body and response

```json
{ "voteType": 1 }
```

Use `1` for upvote and `-1` for downvote. Posting the same vote again leaves it unchanged. The response contains `{ "message", "votes", "userVote" }`. Removing a vote returns the same fields with `userVote: 0`; it returns `404` when the caller has no vote to remove.

## Communities and moderation

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/communities?search=<text>` | Optional | Search visible communities. `r/` prefix is accepted. |
| `GET` | `/api/communities/:name` | Optional | Get community details by name. |
| `POST` | `/api/communities` | Required | Create a community; creator becomes its moderator. |
| `POST` | `/api/communities/:id/join` | Required | Join a Public community. |
| `DELETE` | `/api/communities/:id/leave` | Required | Leave a community. |
| `POST` | `/api/communities/request/:name` | Required | Request to join a Restricted or Private community. |
| `GET` | `/api/communities/request/:name` | Required | Check the caller's request status. |
| `POST` | `/api/communities/:id/approve` | Moderator | Approve a pending member request. |
| `GET` | `/api/communities/:id/requests` | Moderator | List pending requests. |
| `DELETE` | `/api/communities/:id/requests/:userId` | Moderator | Reject a pending request. |
| `GET` | `/api/communities/:id/members` | Moderator | List active members. |
| `DELETE` | `/api/communities/:id/members/:userId` | Moderator | Remove a member. |
| `POST` | `/api/communities/:id/invite` | Moderator | Invite a user to a non-Public community. |
| `GET` | `/api/communities/invitations` | Required | List the caller's invitations. |
| `POST` | `/api/communities/:id/invitation` | Required | Accept or decline an invitation. |
| `DELETE` | `/api/communities/:id/posts/:postId` | Moderator | Remove any post in the moderator's community, including its votes and comments. |
| `DELETE` | `/api/communities/:id/posts/:postId/comments/:commentId` | Moderator | Remove a comment from a community. |

Create community body:

```json
{
  "name": "gardening",
  "description": "A place to discuss gardening",
  "topic": "Hobbies",
  "type": "Public"
}
```

`type` is `Public`, `Restricted`, or `Private`. Community responses include `members`, `joined`, `moderator`, `approved`, `pending`, and `canPost` for the requesting user.

Approve body accepts either `{ "username": "reader_1" }` or `{ "userId": "<user ObjectId>" }`. Invite body is `{ "username": "reader_1" }`. Respond to an invitation with `{ "accept": true }` or `{ "accept": false }`.

Public communities allow users to join directly; posting requires membership. Restricted communities are visible to everyone, but posting and membership require approval. Private communities are visible only to approved members and moderators. The creator has moderator access.

## Comments and replies

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/posts/:postId/comments` | Optional for Public or Restricted. Required for Private. | Get comments as a nested tree, oldest first. |
| `POST` | `/api/posts/:postId/comments` | Required | Add a comment or reply. |
| `PATCH` | `/api/comments/:id` | Required | Edit the caller's comment. |
| `DELETE` | `/api/comments/:id` | Required | Delete the caller's comment. |

Add comment body:

```json
{ "body": "Comment text", "parentId": "<optional parent comment ID>" }
```

`body` must be a non-empty string. Omit `parentId` for a top-level comment; when sent, it must be a comment ID string. Invalid types return `400`. Replies must refer to a non-deleted comment on the same post. Editing uses the same body rule: `{ "body": "New text" }`. Reading comments on a Private post requires a valid Bearer token and an approved membership or moderator role in that community. Guests and authenticated users without access receive `403`. A supplied invalid or expired token returns `401`. Public and Restricted threads support guest reads. Creating a comment or reply in a Restricted or Private community requires an approved membership or moderator role.

The GET response is `{ "count", "comments" }`, with each comment's replies nested under it. Each comment has `isMine: true` when it belongs to the caller (send the Bearer token to get it). The `count` excludes `[deleted]` and `[removed by moderator]` placeholders, so it matches the comment count shown in the feed. The placeholders are still returned in `comments` so their replies keep their place. Deleting a comment with replies keeps a `[deleted]` placeholder; a comment without replies is removed. Community moderators can remove comments through the community moderation route, which leaves a `[removed by moderator]` placeholder.

## AI summary

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/ai/summarize` | Required | Generate a short summary for post text. |

Body: `{ "title": "...", "content": "..." }`. Provide a non-empty string for `title`. Content may be omitted, empty, or a string; any other type returns `400`. The backend trims content and uses up to 5,000 characters. Success returns `200` with `{ "summary": "..." }`.

| Status | Condition |
|---|---|
| `400` | The title is missing, blank, or not a string; the content is not a string; or the request JSON is malformed. |
| `401` | The Bearer token is missing, invalid, or expired. |
| `413` | The JSON body exceeds the general request limit. |
| `429` | Gemini returned a rate-limit response. |
| `500` | `GEMINI_API_KEY` or `GEMINI_MODEL` is missing, or an unexpected error occurred. |
| `502` | Gemini could not be reached, returned another non-success response, or returned no summary text. |
| `504` | Gemini did not answer within 20 seconds. |

### Ask AI about a post

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/ai/posts/:postId/ask` | Required | Answer a question, or do a simple task such as translating, using only the post and its comments. |

Body: `{ "question": "..." }` (a question or a simple task, such as "Translate it into Arabic"). The question must be a non-empty string of at most 300 characters. The backend sends the post and up to 50 non-deleted comments to Gemini. Success returns `200` with `{ "answer": "..." }`. When the post and comments do not contain the answer, the AI replies "The post and comments don't say." Posts in Private communities require an approved membership or moderator role (`403` otherwise). Other errors match the summary endpoint (`400`, `401`, `404`, `429`, `500`, `502`, `504`).

## Health and legacy uploads

- `GET /` returns `Reddit Clone API is running`.
- `/uploads/<filename>` serves legacy files from the backend uploads folder. New post media is stored as Base64 data URLs in the database.

## Common errors

Errors generally return `{ "message": "..." }`. Common statuses include:

- `400`: malformed JSON, invalid fields or IDs, unsupported media, or invalid vote value.
- `401`: missing, invalid, or expired bearer token.
- `403`: insufficient community membership, privacy, ownership, or moderator access.
- `404`: resource or route not found.
- `409`: duplicate account/community data or conflicting membership/invitation state.
- `413`: request body exceeds the configured size limit.
- `500`: unexpected server error. Internal exception details are logged server-side rather than returned by the posts or general server error handlers.
