// src/pages/LoginPage.jsx
import React, { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import axios from "axios";
import { decodeJWT, setAuth } from "../utils/auth"; 
// decodeJWT → helps extract user info from token
// setAuth → stores token + user info in localStorage

export default function LoginPage() {
  // ------------------------------
  // Local state for form handling
  // ------------------------------
  const [email, setEmail] = useState(""); // user email
  const [password, setPassword] = useState(""); // user password
  const [errorMsg, setErrorMsg] = useState(""); // error messages
  const [showPassword, setShowPassword] = useState(false); // toggle password visibility

  const navigate = useNavigate(); // used for navigation after login
  const location = useLocation(); // used to know where user came from (if redirected to login)

  // If user was redirected here from a protected route, this keeps that path
  const fromLocation = location.state?.from;

  // ------------------------------
  // Handle login form submission
  // ------------------------------
  const handleLogin = async (e) => {
    e.preventDefault(); // prevent form refresh
    setErrorMsg(""); // clear old errors before new attempt

    try {
      // 1️⃣ Send email + password to backend API
      const res = await axios.post("http://localhost:5000/auth/login", {
        email,
        password,
      });

      // 2️⃣ Extract token + user object from backend response
      const { access_token, user } = res.data;

      // 3️⃣ Save both token + user to localStorage (auth.js handles this)
      setAuth(access_token, user);

      // ------------------------------
      // Decide where to redirect:
      // ------------------------------
      let redirectPath = "/map"; // default: send normal users to map

      if (fromLocation?.pathname) {
        // if redirected here after trying to access a protected page → go back there
        redirectPath = fromLocation.pathname;
      } else if (user?.role === "admin") {
        // if user is admin → go to admin dashboard
        redirectPath = "/admin/dashboard";
      }

      // Navigate to final path (replace:true prevents going back to login with back button)
      navigate(redirectPath, { replace: true });
    } catch (err) {
      // 5️⃣ Handle errors: show server message or fallback "Login failed"
      setErrorMsg(err.response?.data?.msg || "Login failed");
    }
  };

  // ------------------------------
  // UI Section (form + messages)
  // ------------------------------
  return (
    <div className="min-h-screen flex items-center justify-center bg-pink-50 px-4">
      <div className="w-full max-w-md bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-2xl font-semibold text-center text-pink-600 mb-4">
          Login to Hers Map
        </h2>

        {/* Show error message if login fails */}
        {errorMsg && (
          <div className="bg-red-100 text-red-700 p-2 rounded mb-4 text-sm text-center">
            {errorMsg}
          </div>
        )}

        {/* Login form */}
        <form onSubmit={handleLogin} className="space-y-4">
          {/* Email field */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              className="mt-1 w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-pink-400"
              value={email}
              onChange={(e) => setEmail(e.target.value)} // update email state
              required
              autoFocus
            />
          </div>

          {/* Password field with toggle visibility */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                className="mt-1 w-full border border-gray-300 rounded px-3 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-pink-400"
                value={password}
                onChange={(e) => setPassword(e.target.value)} // update password state
                required
              />
              {/* Toggle button for password visibility */}
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 px-2 flex items-center text-gray-600"
              >
                {showPassword ? "🙈" : "👁"}
              </button>
            </div>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            className="w-full bg-pink-500 hover:bg-pink-600 text-white py-2 rounded font-semibold transition"
          >
            Log In
          </button>
        </form>

        {/* Link to signup page */}
        <p className="mt-4 text-center text-sm text-gray-600">
          Don't have an account?{" "}
          <Link to="/signup" className="text-pink-600 hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}
