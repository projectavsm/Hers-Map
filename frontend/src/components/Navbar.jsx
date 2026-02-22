// src/components/Navbar.jsx
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import logo from "../assets/images/logo.png";
import React from "react";
import { isAdmin } from "../utils/auth"; // ✅ checks role from decoded token

export default function Navbar() {
  const navigate = useNavigate();

  // ✅ Get user object from localStorage
  const storedUser = localStorage.getItem("user");
  const user = storedUser ? JSON.parse(storedUser) : null;

  // ✅ Logout handler
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <nav className="flex items-center justify-between px-4 py-2 shadow">
      {/* Logo and title */}
      <Link to="/" className="flex items-center gap-2">
        <img src={logo} alt="Hers Map Logo" className="h-10 w-auto" />
        <span className="font-bold text-lg">Hers Map</span>
      </Link>

      {/* Links */}
      <div className="space-x-4 flex items-center">
        <Link to="/" className="hover:underline">Home</Link>
        <Link to="/map" className="hover:underline">Map</Link>

        {/* ✅ Only visible if user is admin */}
        {isAdmin() && (
          <Link
            to="/admin/dashboard"
            className="hover:underline font-semibold text-pink-600"
          >
            Admin Dashboard
          </Link>
        )}

        {/* ✅ User info + Logout if logged in */}
        {user ? (
          <>
            <span className="text-pink-600 font-medium">
              {/* Prefer name → fallback to email → fallback to "User" */}
              {user.name || user.email || "User"}
            </span>
            <button
              onClick={handleLogout}
              className="bg-pink-500 hover:bg-pink-600 text-white px-3 py-1 rounded text-sm"
            >
              Logout
            </button>
          </>
        ) : (
          <Link to="/login" className="hover:underline">Login</Link>
        )}
      </div>
    </nav>
  );
}
