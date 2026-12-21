import { API_URL } from "../apiConfig";
import { getToken } from "../users/currentUser";

async function request(path = "", method = "GET", body) {
  const token = getToken();
  const loggedIn = token && token !== "demo-token";

  if (method !== "GET" && !loggedIn)
    throw new Error("Please log in first");

  const headers = { "Content-Type": "application/json" };

  if (loggedIn) headers.Authorization = `Bearer ${token}`;

  const url = `${API_URL}/api/communities${path}`;

  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  const text = await res.text();
  let data = {};

  try {
    data = JSON.parse(text);
  } catch {}

  if (!res.ok) {
    const message = text.match(/Cannot (GET|POST|DELETE|PATCH|PUT) [^<\n]+/);
    throw new Error(
      data.message || message?.[0] || `Request failed (${res.status}): ${method} ${path}`
    );
  }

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

// Invitations
export const inviteMember = (id, username) =>
  request(`/${id}/invite`, "POST", { username });

export const getInvitations = () =>
  request("/invitations");

export const respondInvitation = (id, accept) =>
  request(`/${id}/invitation`, "POST", { accept });

// Community members
export const getMembers = id =>
  request(`/${id}/members`);

export const removeMember = (id, userId) =>
  request(`/${id}/members/${userId}`, "DELETE");
