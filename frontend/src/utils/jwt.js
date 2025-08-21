import jwtDecode from "jwt-decode";

export function getToken() {
  return localStorage.getItem("jwt_token");
}

export function isTokenValid() {
  const token = getToken();
  if (!token) return false;
  try {
    const decoded = jwtDecode(token);
    return decoded.exp > Date.now() / 1000;
  } catch {
    return false;
  }
}

export function logout() {
  localStorage.removeItem("jwt_token");
}
