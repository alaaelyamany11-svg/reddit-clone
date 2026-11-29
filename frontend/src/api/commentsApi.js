const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// TEMPORARY: fake logged-in user until Member 1's real login is ready
const CURRENT_USER_ID = "64b7f0c2a1b2c3d4e5f60001";

// Sends a request to the backend and returns the JSON, or throws an error with the backend's message
async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "x-user-id": CURRENT_USER_ID,
      ...options.headers,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || "Something went wrong");
  }
  return data;
}

export function getComments(postId) {
  return request(`/api/posts/${postId}/comments`);
}

export function addComment(postId, body, parentId = null) {
  return request(`/api/posts/${postId}/comments`, {
    method: "POST",
    body: JSON.stringify({ body, parentId }),
  });
}