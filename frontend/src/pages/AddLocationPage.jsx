import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import axios from "axios";

// ------------------------
// Fix Leaflet marker issue
// ------------------------
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// ------------------------
// Marker Component
// ------------------------
function LocationMarker({ setLatitude, setLongitude }) {
  const [position, setPosition] = useState(null);

  useMapEvents({
    click(e) {
      setPosition(e.latlng);
      setLatitude(e.latlng.lat);
      setLongitude(e.latlng.lng);
      console.log('📍 Map clicked:', e.latlng.lat, e.latlng.lng);
    },
  });

  return position ? <Marker position={position}></Marker> : null;
}

// ------------------------
// Add Location Page
// ------------------------
export default function AddLocationPage() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [resourceType, setResourceType] = useState("Pads");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ------------------------
  // Form Submit Handler - FIXED VERSION
  // ------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setIsSubmitting(true);

    try {
      // Require coordinates
      if (latitude === null || longitude === null) {
        setErrorMsg("Please select a location on the map");
        setIsSubmitting(false);
        return;
      }

      // Require name
      if (!name.trim()) {
        setErrorMsg("Location name is required");
        setIsSubmitting(false);
        return;
      }

      // Get JWT from localStorage - try multiple possible keys
      const token = localStorage.getItem("jwt_token") || 
                   localStorage.getItem("token") || 
                   localStorage.getItem("authToken");
      
      // ADDED: Debug JWT token storage and validity (remove in production)
      console.log('🔐 Token found:', !!token);
      
      // ADDED: Check if token looks like a valid JWT (remove in production)
      if (token) {
        const tokenParts = token.split('.');
        if (tokenParts.length !== 3) {
          console.warn('⚠️ Invalid JWT format');
        }
      }
      
      if (!token) {
        console.log('❌ No token found, redirecting to login');
        navigate("/login");
        setIsSubmitting(false);
        return;
      }

      // Prepare payload matching your database schema
      const payload = {
        name: name.trim(),
        address: address.trim() || null,
        description: note.trim() || null,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        resource_type: resourceType // FIXED: Changed from product_name to resource_type
      };

      console.log('📤 Submitting payload:', payload);

      // Make API request
      const res = await axios.post("http://localhost:5000/api/locations", payload, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        withCredentials: false,
      });

      console.log("✅ Location submitted successfully");
      setSubmitted(true);
      
    } catch (err) {
      console.error("❌ Submission Error:", err);
      console.error("❌ Error response:", err.response?.data);
      console.error("❌ Error status:", err.response?.status);

      // FIXED: Only treat 401 as authentication error, not 422
      // 422 is for validation errors, not authentication
      if (err.response?.status === 401) {
        // JWT expired, invalid, or missing
        console.log('🔄 Token invalid (401 Unauthorized), clearing and redirecting');
        localStorage.removeItem("jwt_token");
        localStorage.removeItem("token");
        localStorage.removeItem("authToken");
        navigate("/login");
        setIsSubmitting(false);
        return;
      }

      // ADDED: Handle 422 validation errors properly
      if (err.response?.status === 422) {
        console.log('📝 Validation error (422):', err.response?.data?.msg);
        let validationMsg = err.response?.data?.msg || "Validation failed. Please check your input.";
        setErrorMsg(validationMsg);
        setIsSubmitting(false);
        return;
      }

      // Handle other errors (500, network errors, etc.)
      let errorMessage = "Failed to submit location. Please try again.";
      
      if (err.response?.data?.msg) {
        errorMessage = err.response.data.msg;
      } else if (err.response?.data?.error) {
        errorMessage = err.response.data.error;
      } else if (err.message) {
        errorMessage = err.message;
      }

      setErrorMsg(errorMessage);
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-pink-50">
        <div className="max-w-md mx-4">
          <div className="p-6 bg-green-50 rounded-lg shadow-lg text-green-800 text-center">
            <div className="text-4xl mb-4">✅</div>
            <h3 className="text-xl font-semibold mb-2">Thank You!</h3>
            <p className="mb-4">Your location suggestion has been received and is pending approval by our admin team.</p>
            <button 
              onClick={() => navigate('/')}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition"
            >
              View on Map
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-pink-50 px-4 space-y-6">
      <form onSubmit={handleSubmit} className="w-full max-w-md bg-white p-6 shadow-xl rounded-2xl space-y-4">
        <h2 className="text-2xl font-bold text-center text-pink-600 mb-4">Add a Resource Location</h2>

        {errorMsg && (
          <div className="bg-red-100 border border-red-300 text-red-700 p-3 rounded text-sm">
            {errorMsg}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Location Name *
          </label>
          <input
            type="text"
            placeholder="e.g., Community Center"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
            required
            disabled={isSubmitting}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Resource Type *
          </label>
          <select
            value={resourceType}
            onChange={(e) => setResourceType(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
            required
            disabled={isSubmitting}
          >
            <option value="Pads">Pads</option>
            <option value="Sanitary Kits">Sanitary Kits</option>
            <option value="Pads/Tampons">Pads/Tampons</option>
            <option value="Restrooms">Restrooms</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Address / Location Details
          </label>
          <input
            type="text"
            placeholder="Street address or landmark"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
            disabled={isSubmitting}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Additional Notes
          </label>
          <textarea
            placeholder="Any additional information..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent resize-none"
            disabled={isSubmitting}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Select Location on Map *
          </label>
          <div className="w-full h-64 border border-gray-300 rounded-lg overflow-hidden">
            <MapContainer 
              center={[27.7, 85.32]} 
              zoom={13} 
              style={{ height: "100%", width: "100%" }}
            >
              <TileLayer 
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" 
                attribution="&copy; OpenStreetMap contributors" 
              />
              <LocationMarker setLatitude={setLatitude} setLongitude={setLongitude} />
            </MapContainer>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Click on the map to select the exact location
          </p>
          {latitude !== null && longitude !== null && (
            <p className="text-xs text-green-600 mt-1">
              ✓ Location selected: {latitude.toFixed(5)}, {longitude.toFixed(5)}
            </p>
          )}
        </div>

        <button 
          type="submit" 
          disabled={isSubmitting}
          className={`w-full py-3 rounded-lg font-semibold transition ${
            isSubmitting 
              ? 'bg-gray-400 cursor-not-allowed' 
              : 'bg-pink-500 hover:bg-pink-600'
          } text-white`}
        >
          {isSubmitting ? (
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Submitting...
            </div>
          ) : (
            'Submit Location'
          )}
        </button>
      </form>
    </div>
  );
}