

export function getToken() {
  const token = sessionStorage.getItem("token");
  return token && token !== "demo-token" ? token : null;
}


export function getCurrentUserId() {
  const token = getToken();
  if (!token) return null;

  try {
    const payload = token.split(".")[1];
    const decoded = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    return decoded.id || null;
  } catch {
    return null;
  }
}
