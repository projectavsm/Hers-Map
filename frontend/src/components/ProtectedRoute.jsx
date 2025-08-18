// src/components/ProtectedRoute.jsx
import React, { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

export default function ProtectedRoute({ children, adminOnly = false }) {
  const { isLoggedIn } = useContext(AuthContext);
  const user = JSON.parse(localStorage.getItem("user")); // get user info

  // Admin-only route → check role
  if (adminOnly) {
    if (!isLoggedIn || user?.role !== "admin") {
      return <Navigate to="/" replace />; // redirect to home if not admin
    }
  }

  return children;
}
