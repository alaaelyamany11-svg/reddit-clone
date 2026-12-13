import { API_URL } from "../apiConfig";
import { getToken } from "../currentUser";

async function request(path = "", method = "GET", body) {
  const token = getToken();

  if (method !== "GET" && !token)
    throw new Error("Please log in first");

  const headers = { "Content-Type": "application/json" };

  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}/api/communities${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok)
    throw new Error(data.message || `Request failed (${res.status})`);

  return data;
}

export const getCommunities = () => request();

export const createCommunity = data =>
  request("", "POST", data);

export const joinCommunity = id =>
  request(`/${id}/join`, "POST");

export const leaveCommunity = id =>
  request(`/${id}/leave`, "DELETE");

export const removePost = (id, postId) =>
  request(`/${id}/posts/${postId}`, "DELETE");

export const approveMember = (id, username) =>
  request(`/${id}/approve`, "POST", { username });

export const requestJoin = name =>
  request(`/request/${encodeURIComponent(name)}`, "POST");

export const requestStatus = name =>
  request(`/request/${encodeURIComponent(name)}`);

export const getPendingRequests = id =>
  request(`/${id}/requests`);

export const rejectRequest = (id, userId) =>
  request(`/${id}/requests/${userId}`, "DELETE");
