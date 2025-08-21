// src/pages/MapPage.jsx
import React, { useEffect, useState, useMemo, useRef } from "react";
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

// 🔧 Fix for marker icons
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Import API function
import { getApprovedLocations } from '../services/locationApi';

// Fix for default markers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

// 🌐 Language options and initial filter
const LANGUAGES = {
  en: { label: "EN 🇬🇧", key: "name" },
  ne: { label: "NE 🇳🇵", key: "name_ne" },
};

export default function MapPage() {
  const navigate = useNavigate();
  const mapRef = useRef();

  // 🆕 NEW: State for both GeoJSON and API locations
  const [geoData, setGeoData] = useState(null);
  const [apiLocations, setApiLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  // ✅ Filters
  const [selectedLang, setSelectedLang] = useState("en");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // 🔃 Fetch data on load
  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true);
      
      try {
        // Fetch both GeoJSON and API locations in parallel
        const [geoJsonResponse, apiLocationsData] = await Promise.all([
          fetch("/export.geojson").then(res => {
            if (!res.ok) throw new Error("Failed to fetch GeoJSON");
            return res.json();
          }).catch(err => {
            console.warn("GeoJSON not found, continuing without it:", err);
            return null;
          }),
          getApprovedLocations().catch(err => {
            console.warn("Could not fetch API locations:", err);
            return [];
          })
        ]);

        setGeoData(geoJsonResponse);
        setApiLocations(apiLocationsData);
        
      } catch (err) {
        console.error("Error loading data:", err);
        setFetchError("Could not load all map data. Some locations may be missing.");
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, []);

  // ⚙️ Filter & prepare map markers
  const featuresToShow = useMemo(() => {
    const allFeatures = [];

    // Add GeoJSON features (existing static data)
    if (geoData?.features) {
      const geoFeatures = geoData.features.filter(
        (f) =>
          f.geometry.type === "Point" &&
          (selectedCategory === "All" ||
            f.properties?.type?.toLowerCase() === selectedCategory.toLowerCase())
      );
      allFeatures.push(...geoFeatures);
    }

    // 🆕 NEW: Add API locations (user-submitted approved locations)
    const apiFeatures = apiLocations
      .filter(location => 
        selectedCategory === "All" || 
        location.resource_type?.toLowerCase() === selectedCategory.toLowerCase()
      )
      .map(location => ({
        id: `api-${location.id}`,
        geometry: {
          type: "Point",
          coordinates: [location.longitude, location.latitude]
        },
        properties: {
          name: location.name,
          name_ne: location.name_ne,
          type: location.resource_type,
          description: location.description,
          address: location.address,
          source: 'user-submitted'
        }
      }));

    allFeatures.push(...apiFeatures);

    return allFeatures.slice(0, 500); // Cap for performance
  }, [geoData, apiLocations, selectedCategory]);

  // 🔁 Navigate to appropriate page
  const handleContactClick = () => {
    if (localStorage.getItem("token")) navigate("/add-location");
    else navigate("/signup");
  };

  // 📍 Handle location click from sidebar
  const handleLocationClick = (location) => {
    if (mapRef.current) {
      const map = mapRef.current;
      map.setView([location.latitude, location.longitude], 16);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gray-100">

      {/* 🗺️ Map Viewer */}
      <div className="flex-1 h-72 md:h-screen relative">
        {/* Loading */}
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white z-10">
            <p className="text-gray-600 text-sm">Loading map data...</p>
          </div>
        )}

        {/* Error */}
        {fetchError && (
          <div className="absolute top-4 left-4 right-4 bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-2 rounded z-10">
            <p className="text-sm">{fetchError}</p>
          </div>
        )}

        {/* Leaflet Map with Clustering */}
        {!loading && (
          <MapContainer
            ref={mapRef}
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
                const nepaliName = feature.properties?.name_ne || feature.properties?.["name:ne"];
                const englishName = feature.properties?.name;
                const category = feature.properties?.type;
                const description = feature.properties?.description;
                const address = feature.properties?.address;
                const isUserSubmitted = feature.properties?.source === 'user-submitted';
                
                const displayName =
                  feature.properties?.[LANGUAGES[selectedLang].key] ||
                  (selectedLang === "ne" ? nepaliName : englishName) ||
                  englishName ||
                  nepaliName ||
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
                      <div className="min-w-[200px]">
                        <b className={isUserSubmitted ? "text-pink-600" : ""}>{displayName}</b>
                        {isUserSubmitted && (
                          <div className="text-xs text-pink-500 font-medium">📍 Community Added</div>
                        )}
                        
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
                          <div className="text-xs text-gray-600 font-medium">
                            🏷️ {category}
                          </div>
                        )}
                        
                        {address && (
                          <div className="text-xs text-gray-500">
                            📍 {address}
                          </div>
                        )}
                        
                        {description && (
                          <div className="text-xs text-gray-700 mt-1 italic">
                            {description}
                          </div>
                        )}
                      </div>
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
            <option value="Emergency Supplies">Emergency Supplies</option>
          </select>
        </div>

        {/* Status Info */}
        <div className="mb-4 p-3 bg-pink-50 rounded-lg">
          <div className="text-sm text-gray-600">
            Showing {featuresToShow.length} locations
          </div>
          {apiLocations.length > 0 && (
            <div className="text-xs text-pink-600">
              📍 {apiLocations.length} community-added locations
            </div>
          )}
        </div>

        {/* List of approved locations */}
        <h3 className="text-lg font-semibold mb-4 text-pink-600">
          Community Resources
        </h3>
        {apiLocations.length > 0 ? (
          <ul className="space-y-4">
            {apiLocations
              .filter(location => 
                selectedCategory === "All" || 
                location.resource_type?.toLowerCase() === selectedCategory.toLowerCase()
              )
              .map((location) => (
                <li
                  key={location.id}
                  className="border border-pink-100 p-3 rounded-lg bg-pink-50 hover:bg-pink-200 transition cursor-pointer"
                  onClick={() => handleLocationClick(location)}
                >
                  <div className="font-medium text-pink-700">{location.name}</div>
                  <div className="text-sm text-gray-600">{location.resource_type || 'General'}</div>
                  <div className="text-xs text-gray-500">{location.address || 'Address not provided'}</div>
                  {location.description && (
                    <div className="text-xs italic text-gray-800 mt-1">{location.description}</div>
                  )}
                </li>
              ))}
          </ul>
        ) : (
          <div className="text-sm text-gray-500 italic p-4 border border-gray-200 rounded-lg">
            No community resources available yet. Be the first to add one!
          </div>
        )}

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