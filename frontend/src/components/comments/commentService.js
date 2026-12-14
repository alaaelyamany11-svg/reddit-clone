import { API_URL } from "../../apiConfig";
import { getToken } from "../../currentUser";


async function request(path, options = {}, needsLogin = false) {
  const headers = {};

  if (options.body) {
    headers["Content-Type"] = "application/json";
  }

  if (needsLogin) {
    const token = getToken();
    if (!token) {
      throw new Error("Please log in first");
    }
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}/api${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.message || "Something went wrong");
  }
  return data;
}
function normalize(comment) {
  return {
    ...comment,
    author: comment.isDeleted ? "[deleted]" : comment.author?.username || "[deleted]",
    authorId: comment.author?._id || null,
    replies: (comment.replies || []).map(normalize),
  };
}

export async function getComments(postId) {
  const data = await request(`/posts/${postId}/comments`);
  return { count: data.count, comments: data.comments.map(normalize) };
}

export async function addComment(postId, body, parentId = null) {
  return request(
    `/posts/${postId}/comments`,
    { method: "POST", body: JSON.stringify({ body, parentId }) },
    true
  );
}

export async function editComment(id, body) {
  return request(
    `/comments/${id}`,
    { method: "PATCH", body: JSON.stringify({ body }) },
    true
  );
}

export async function deleteComment(id) {
  return request(`/comments/${id}`, { method: "DELETE" }, true);
}

export async function removeCommentByModerator(id, postId) {
  const post = await request(`/posts/${postId}`);
  const communityId = post.community?._id || post.community;

  return request(
    `/communities/${communityId}/posts/${postId}/comments/${id}`,
    { method: "DELETE" },
    true
  );
}
