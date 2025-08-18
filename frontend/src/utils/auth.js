// src/utils/auth.js

/**
 * Decode JWT payload safely and return JSON object
 * @param {string} token - JWT from backend
 * @returns {Object|null} - Decoded payload or null if invalid
 */
export function decodeJWT(token) {
  try {
    // ✅ Extract the middle part of JWT (payload)
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');

    // ✅ Decode Base64 → URI → JSON
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );

    return JSON.parse(jsonPayload); // return parsed payload
  } catch (e) {
    console.error("Invalid JWT:", e);
    return null; // return null if decoding fails
  }
}

/**
 * Save token + user object into localStorage after login
 * This ensures user info is always accessible across app reloads
 * @param {string} token - JWT token from backend
 * @param {Object} user - user object returned by backend (id, name, email, role)
 */
export function setAuth(token, user) {
  localStorage.setItem("token", token); // Store raw JWT
  localStorage.setItem("user", JSON.stringify(user)); // Store user object
}

/**
 * Get JWT token from localStorage
 * Useful for API requests with Authorization headers
 */
export function getToken() {
  return localStorage.getItem("token");
}

/**
 * Get current user object
 * Priority order:
 *   1. Use `user` stored in localStorage (more reliable, has name/email)
 *   2. If missing, decode JWT payload and return `sub` field (fallback)
 */
export function getCurrentUser() {
  // ✅ First check if user object is saved in localStorage
  const storedUser = localStorage.getItem("user");
  if (storedUser) {
    return JSON.parse(storedUser); // return saved user object
  }

  // ✅ Fallback: decode JWT and extract `sub` (user data)
  const token = getToken();
  if (!token) return null;

  const decoded = decodeJWT(token);
  return decoded?.sub || null;
}

/**
 * Check if current user has role "admin"
 * @returns {boolean} - true if admin, false otherwise
 */
export function isAdmin() {
  const user = getCurrentUser();
  return user?.role === "admin"; // return true if role = admin
}

/**
 * Logout helper
 * Clears both token & user from localStorage
 * Then you can redirect to login page
 */
export function logout() {
  localStorage.removeItem("token"); // clear JWT
  localStorage.removeItem("user");  // clear stored user
}
