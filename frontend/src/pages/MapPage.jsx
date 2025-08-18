// src/pages/MapPage.jsx
import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
} from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";

// 🌐 Language options and initial filter
const LANGUAGES = {
  en: { label: "EN 🇬🇧", key: "name" },
  ne: { label: "NE 🇳🇵", key: "name:ne" },
};

// 🧃 Sidebar resource example (can also filter these)
const mockResources = [
  {
    id: 1,
    name: "Women's Restroom - Main Library",
    type: "Pads/Tampons",
    address: "First Floor, Main Library",
    note: "Stock checked on July 15",
  },
  {
    id: 2,
    name: "Health Center",
    type: "Pads",
    address: "Near North Gate",
    note: "Open M-F 9am-5pm",
  },
  {
    id: 3,
    name: "Student Union Building",
    type: "Sanitary Kits",
    address: "Ground Floor, by Cafe",
    note: "Safe space partner",
  },
];

export default function MapPage() {
  const navigate = useNavigate();

  const [geoData, setGeoData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  // ✅ Filters
  const [selectedLang, setSelectedLang] = useState("en");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // 🔃 Fetch GeoJSON on load
  useEffect(() => {
    fetch("/export.geojson")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch GeoJSON");
        return res.json();
      })
      .then((data) => {
        setGeoData(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("GeoJSON load error:", err);
        setFetchError("Could not load map data. Please try again later.");
        setLoading(false);
      });
  }, []);

  // ⚙️ Filter & prepare map markers
  const featuresToShow = useMemo(() => {
    if (!geoData?.features) return [];

    const points = geoData.features.filter(
      (f) =>
        f.geometry.type === "Point" &&
        (selectedCategory === "All" ||
          f.properties?.type?.toLowerCase() === selectedCategory.toLowerCase())
    );

    return points.slice(0, 500); // Cap for performance
  }, [geoData, selectedCategory]);

  // 🔁 Navigate to appropriate page
  const handleContactClick = () => {
    if (localStorage.getItem("token")) navigate("/add-location");
    else navigate("/signup");
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gray-100">

      {/* 🗺️ Map Viewer */}
      <div className="flex-1 h-72 md:h-screen relative">
        {/* Loading */}
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white z-10">
            <p className="text-gray-600 text-sm">Loading map...</p>
          </div>
        )}

        {/* Error */}
        {fetchError && (
          <div className="absolute inset-0 flex items-center justify-center bg-white z-10">
            <p className="text-red-600 text-center px-4">{fetchError}</p>
          </div>
        )}

        {/* Leaflet Map with Clustering */}
        {!loading && !fetchError && (
          <MapContainer
            center={[27.7, 85.32]}
            zoom={13}
            minZoom={12}
            maxZoom={18}
            style={{ height: "100%", width: "100%" }}
          >
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <MarkerClusterGroup chunkedLoading showCoverageOnHover={false}>
              {featuresToShow.map((feature, idx) => {
                const nepaliName = feature.properties?.["name:ne"];
                const englishName = feature.properties?.name;
                const category = feature.properties?.type;
                const displayName =
                  feature.properties?.[LANGUAGES[selectedLang].key] ||
                  nepaliName ||
                  englishName ||
                  "Unnamed location";

                return (
                  <Marker
                    key={feature.id || idx}
                    position={[
                      feature.geometry.coordinates[1],
                      feature.geometry.coordinates[0],
                    ]}
                  >
                    <Popup>
                      <b>{displayName}</b>
                      {/* Optional: secondary label */}
                      {englishName &&
                        nepaliName &&
                        selectedLang === "ne" &&
                        nepaliName !== englishName && (
                          <div className="text-xs text-gray-500">
                            {englishName}
                          </div>
                        )}
                      {category && (
                        <div className="text-xs text-gray-500">
                          • {category}
                        </div>
                      )}
                    </Popup>
                  </Marker>
                );
              })}
            </MarkerClusterGroup>
          </MapContainer>
        )}
      </div>

      {/* 📋 Sidebar */}
      <aside className="w-full md:w-1/3 bg-white shadow-xl z-20 p-5 overflow-auto">
        {/* Language & Category Selector */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
          {/* 🌐 Language Toggle */}
          <div className="flex gap-2">
            {Object.keys(LANGUAGES).map((lang) => (
              <button
                key={lang}
                className={`px-3 py-1 rounded border text-sm ${
                  selectedLang === lang
                    ? "bg-pink-500 text-white"
                    : "border-pink-300 text-pink-600"
                }`}
                onClick={() => setSelectedLang(lang)}
              >
                {LANGUAGES[lang].label}
              </button>
            ))}
          </div>

          {/* 🔍 Resource Type Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="border border-pink-300 rounded px-3 py-1 text-sm"
          >
            <option value="All">Show All</option>
            <option value="Pads">Pads</option>
            <option value="Sanitary Kits">Sanitary Kits</option>
            <option value="Pads/Tampons">Pads/Tampons</option>
            <option value="Restrooms">Restrooms</option>
          </select>
        </div>

        {/* List of static mock resources */}
        <h3 className="text-lg font-semibold mb-4 text-pink-600">
          Resources on Your Campus
        </h3>
        <ul className="space-y-4">
          {mockResources.map((res) => (
            <li
              key={res.id}
              className="border border-pink-100 p-3 rounded-lg bg-pink-50 hover:bg-pink-100 transition"
            >
              <div className="font-medium text-pink-700">{res.name}</div>
              <div className="text-sm text-gray-600">{res.type}</div>
              <div className="text-xs text-gray-500">{res.address}</div>
              <div className="text-xs italic text-gray-800">{res.note}</div>
            </li>
          ))}
        </ul>

        {/* Contact us */}
        <div className="mt-6 text-sm text-center text-gray-400">
          Want to add or update a location?{" "}
          <button
            type="button"
            className="text-pink-600 underline cursor-pointer bg-transparent border-none p-0"
            onClick={handleContactClick}
          >
            Contact us!
          </button>
        </div>
      </aside>
    </div>
  );
}
