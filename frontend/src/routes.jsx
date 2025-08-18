// src/routes.jsx
import React from "react";
import { Route, Routes, Navigate, useLocation } from "react-router-dom";

import Home from "./pages/HomePage";
import MapPage from "./pages/MapPage";
import Login from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import AddLocationPage from "./pages/AddLocationPage";
import AdminDashboard from "./pages/AdminDashboard";

import { getCurrentUser } from "./utils/auth";

// Dedicated AdminRoute component to protect admin-only pages
function AdminRoute({ children }) {
  const location = useLocation();
  const user = getCurrentUser();

  // If no user, redirect to login and remember current location
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // If logged in but not admin, redirect to homepage (or other safe page)
  if (user.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  // User is admin — render admin page
  return children;
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<Home />} />
      <Route path="/map" element={<MapPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/add-location" element={<AddLocationPage />} />

      {/* Protected admin dashboard */}
      <Route
        path="/admin/dashboard"
        element={
          <AdminRoute>
            <AdminDashboard />
          </AdminRoute>
        }
      />
    </Routes>
  );
}
