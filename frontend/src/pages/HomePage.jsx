import { Link, useNavigate } from "react-router-dom";
import logo from "../assets/images/logo.png";
import React, { useEffect, useState } from "react";

export default function HomePage() {
  const navigate = useNavigate();

  // ----------------------------
  // State to check if user is logged in
  // ----------------------------
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (storedUser) {
      setIsLoggedIn(true);
      setUser(storedUser);
    }
  }, []);

  // ----------------------------
  // Handle logout
  // ----------------------------
  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("access_token");
    setIsLoggedIn(false);
    setUser(null);
    navigate("/"); // redirect to home
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-rose-100 to-pink-200 text-gray-800 px-4">
      {/* Logo */}
      <img
        src={logo}
        alt="Hers Map Logo"
        className="w-24 h-24 mb-4 rounded-full shadow-md"
      />

      {/* Title */}
      <h1 className="text-3xl font-bold mb-2">Welcome to Hers Map</h1>
      <p className="text-center max-w-md text-lg">
        Empowering menstruators by mapping free and accessible sanitary product
        locations across Nepal. 🌍❤️
      </p>

      {/* Navigation Buttons */}
      <div className="mt-6 flex gap-4">
        <Link
          to="/map"
          className="bg-pink-500 hover:bg-pink-600 text-white px-6 py-2 rounded-lg shadow"
        >
          View Map
        </Link>

        {isLoggedIn ? (
          <button
            onClick={handleLogout}
            className="bg-white border border-pink-400 text-pink-600 px-6 py-2 rounded-lg shadow hover:bg-pink-50"
          >
            Logout
          </button>
        ) : (
          <Link
            to="/login"
            className="bg-white border border-pink-400 text-pink-600 px-6 py-2 rounded-lg shadow hover:bg-pink-50"
          >
            Login
          </Link>
        )}
        
      </div>
    </div>
  );
}
