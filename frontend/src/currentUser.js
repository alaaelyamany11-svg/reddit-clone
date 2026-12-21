// Gets the logged-in user's token from sessionStorage
export function getToken() {
  return sessionStorage.getItem("token");
}
