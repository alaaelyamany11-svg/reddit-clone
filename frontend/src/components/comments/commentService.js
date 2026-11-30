import { CURRENT_USER_ID } from "../../currentUser";

// ---------- Fake database ----------
// A flat list, exactly like the comments collection in MongoDB.
// "post" matches the fake post ids in the Home feed (1, 2, 3).
let comments = [
  {
    _id: "c1", post: "1", author: "Omar", parent: null,
    body: "I'm learning Node.js and Express!",
    isDeleted: false,
    createdAt: "2026-11-29T10:00:00.000Z", updatedAt: "2026-11-29T10:00:00.000Z",
  },
  {
    _id: "c2", post: "1", author: "Sara", parent: "c1",
    body: "Nice! Express is a great place to start.",
    isDeleted: false,
    createdAt: "2026-11-29T11:00:00.000Z", updatedAt: "2026-11-29T11:00:00.000Z",
  },
  {
    _id: "c3", post: "2", author: "Ali", parent: null,
    body: "AI will help us more than it replaces us.",
    isDeleted: false,
    createdAt: "2026-11-29T12:00:00.000Z", updatedAt: "2026-11-29T12:00:00.000Z",
  },
];

// ---------- Helpers ----------

// Same two-pass algorithm as the backend's buildCommentTree
function buildCommentTree(list) {
  const byId = new Map();
  const roots = [];

  for (const c of list) {
    byId.set(c._id, { ...c, replies: [] });
  }
  for (const c of byId.values()) {
    if (c.parent && byId.has(c.parent)) {
      byId.get(c.parent).replies.push(c);
    } else {
      roots.push(c);
    }
  }
  return roots;
}

function findComment(id) {
  const comment = comments.find((c) => c._id === id);
  if (!comment || comment.isDeleted) {
    throw new Error("Comment not found");
  }
  return comment;
}

// ---------- The "API" (same functions the real backend will have) ----------

export async function getComments(postId) {
  const list = comments
    .filter((c) => c.post === String(postId))
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  return { count: list.length, comments: buildCommentTree(list) };
}

export async function addComment(postId, body, parentId = null) {
  if (!body || !body.trim()) {
    throw new Error("Comment cannot be empty");
  }
  if (parentId) {
    const parent = findComment(parentId);
    if (parent.post !== String(postId)) {
      throw new Error("Parent comment not found on this post");
    }
  }

  const now = new Date().toISOString();
  const newComment = {
    _id: "c" + Date.now(),
    post: String(postId),
    author: CURRENT_USER_ID,
    parent: parentId,
    body: body.trim(),
    isDeleted: false,
    createdAt: now,
    updatedAt: now,
  };
  comments = [...comments, newComment];
  return newComment;
}

export async function editComment(id, body) {
  if (!body || !body.trim()) {
    throw new Error("Comment cannot be empty");
  }
  const comment = findComment(id);
  if (comment.author !== CURRENT_USER_ID) {
    throw new Error("You can only edit your own comments");
  }

  comment.body = body.trim();
  comment.updatedAt = new Date().toISOString();
  return comment;
}

export async function deleteComment(id) {
  const comment = findComment(id);
  if (comment.author !== CURRENT_USER_ID) {
    throw new Error("You can only delete your own comments");
  }

  const hasReplies = comments.some((c) => c.parent === id);
  if (hasReplies) {
    comment.isDeleted = true;   // soft delete: keep it for the replies
    comment.body = "[deleted]";
  } else {
    comments = comments.filter((c) => c._id !== id);   // hard delete
  }
  return { softDeleted: hasReplies };
}

export async function removeCommentByModerator(id, postId) {
  const comment = findComment(id);

  if (comment.post !== String(postId)) {
    throw new Error("Comment not found");
  }

  comment.isDeleted = true;
  comment.body = "[removed by moderator]";
}
