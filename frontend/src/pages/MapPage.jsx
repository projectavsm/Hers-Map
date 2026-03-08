// src/pages/MapPage.jsx

import React, { useEffect, useState, useMemo, useRef, Suspense, lazy } from "react";
import { useNavigate } from "react-router-dom";

// 🌍 Import i18n hook (GLOBAL language state)
import { useTranslation } from "react-i18next";

// 🎭 Lazy load MapSection for code-splitting
const MapSection = lazy(() => import("../components/MapSection"));

import Sidebar from "../components/Sidebar";

import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";

// 🔧 Fix for marker icons (Leaflet + Vite compatibility)
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Import API function
import { getApprovedLocations } from "../services/locationApi";

// Fix for default markers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

// 🎨 Loading skeleton for MapSection
function MapLoadingFallback() {
  return (
    <div className="flex-1 h-72 md:h-screen relative bg-gray-200 animate-pulse flex items-center justify-center">
      <p className="text-gray-500">Initializing map...</p>
    </div>
  );
}

export default function MapPage() {

  const navigate = useNavigate();
  const mapRef = useRef();

  // 🌍 Get global language from i18next
  const { i18n } = useTranslation();
  const currentLanguage = i18n.language;

  // 🆕 State for data - separate loading states for each source
  const [geoData, setGeoData] = useState(null);
  const [geoDataLoading, setGeoDataLoading] = useState(true);
  const [geoDataError, setGeoDataError] = useState(null);

  const [apiLocations, setApiLocations] = useState([]);
  const [apiLocationsLoading, setApiLocationsLoading] = useState(true);
  const [apiLocationsError, setApiLocationsError] = useState(null);

  // ✅ Category filter only
  const [selectedCategory, setSelectedCategory] = useState("All");

  // 📱 Mobile bottom sheet state
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);

  // 📏 Detect mobile screen size (< 768px = Tailwind md breakpoint)
  const [isMobileScreen, setIsMobileScreen] = useState(window.innerWidth < 768);

  // 📍 Progressive rendering state: shows only initially loaded + progressively added markers
  const [visibleLocations, setVisibleLocations] = useState([]);

  // Normalize selected category for safe comparisons
  const selectedCategoryNormalized = useMemo(
    () => (selectedCategory || "").toLowerCase().trim(),
    [selectedCategory]
  );

  // 🔃 Fetch GeoJSON independently (non-blocking)
  const geoFetchRef = useRef(false);
  useEffect(() => {
    if (geoFetchRef.current) return;
    geoFetchRef.current = true;

    const fetchGeoData = async () => {
      try {
        const response = await fetch("/export.geojson");
        if (!response.ok) throw new Error("Failed to fetch GeoJSON");
        const data = await response.json();
        setGeoData(data);
        setGeoDataError(null);
      } catch (err) {
        console.error("Error loading GeoJSON:", err);
        setGeoDataError("Could not load GeoJSON data.");
      } finally {
        setGeoDataLoading(false);
      }
    };

    fetchGeoData();
  }, []);

  // 📏 Listen for window resize to detect mobile screen size changes
  useEffect(() => {
    const handleResize = () => {
      setIsMobileScreen(window.innerWidth < 768);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // 🔃 Fetch API locations independently (non-blocking)
  const apiFetchRef = useRef(false);
  useEffect(() => {
    if (apiFetchRef.current) return;
    apiFetchRef.current = true;

    const fetchApiData = async () => {
      try {
        const data = await getApprovedLocations();
        setApiLocations(data || []);
        setApiLocationsError(null);
      } catch (err) {
        console.error("Error loading API locations:", err);
        setApiLocationsError("Could not load community locations.");
      } finally {
        setApiLocationsLoading(false);
      }
    };

    fetchApiData();
  }, []);

  // Determine overall loading and error states
  const loading = geoDataLoading || apiLocationsLoading;
  const fetchError = geoDataError || apiLocationsError;

  // ⚙️ Prepare a single normalized dataset and filter once
  const allLocations = useMemo(() => {
    const list = [];

    // Normalize GeoJSON features into common shape
    if (geoData?.features) {
      for (const f of geoData.features) {
        if (f.geometry?.type !== "Point") continue;
        const props = f.properties || {};
        list.push({
          id: f.id || `geo-${Math.random().toString(36).slice(2, 9)}`,
          source: "geojson",
          latitude: f.geometry.coordinates[1],
          longitude: f.geometry.coordinates[0],
          name: props.name,
          name_ne: props.name_ne,
          type: props.type,
          typeNormalized: (props.type || "").toLowerCase().trim(),
          description: props.description,
          address: props.address,
          raw: f,
        });
      }
    }

    // Normalize API locations into the same shape
    for (const loc of apiLocations || []) {
      list.push({
        id: `api-${loc.id}`,
        source: "api",
        latitude: Number(loc.latitude),
        longitude: Number(loc.longitude),
        name: loc.name,
        name_ne: loc.name_ne,
        type: loc.resource_type,
        typeNormalized: (loc.resource_type || "").toLowerCase().trim(),
        description: loc.description,
        address: loc.address,
        raw: loc,
      });
    }

    return list;
  }, [geoData, apiLocations]);

  // Single source of truth: apply category filtering exactly once
  const filteredLocations = useMemo(() => {
    if (!allLocations) return [];
    if (selectedCategoryNormalized === "all" || selectedCategoryNormalized === "") return allLocations;
    return allLocations.filter((loc) => loc.typeNormalized === selectedCategoryNormalized);
  }, [allLocations, selectedCategoryNormalized]);

  // 📈 Progressive rendering: Load first batch immediately, append additional batches via setTimeout
  // Batch size: 250 items on mobile, 500 items on desktop
  useEffect(() => {
    const timers = [];
    const batchSize = isMobileScreen ? 250 : 500;

    // Load first batch immediately
    const initialBatch = filteredLocations.slice(0, batchSize);
    setVisibleLocations(initialBatch);

    // Schedule additional batches with staggered delays
    let batchIndex = 1;
    for (let offset = batchSize; offset < filteredLocations.length; offset += batchSize) {
      const batchStart = offset;
      const batchEnd = Math.min(offset + batchSize, filteredLocations.length);
      const batch = filteredLocations.slice(batchStart, batchEnd);
      const delay = batchIndex * 100; // Stagger batches by 100ms

      const timer = setTimeout(() => {
        setVisibleLocations(prev => [...prev, ...batch]);
      }, delay);

      timers.push(timer);
      batchIndex++;
    }

    // Clean up timers on effect re-run or unmount
    return () => {
      timers.forEach(timer => clearTimeout(timer));
    };
  }, [filteredLocations, isMobileScreen]);

  // 📐 Invalidate map size when mobile sheet open/close state changes
  useEffect(() => {
    if (mapRef.current) {
      // Use requestAnimationFrame to ensure DOM has updated
      requestAnimationFrame(() => {
        mapRef.current?.invalidateSize();
      });
    }
  }, [isMobileSheetOpen]);

  // Build features expected by MapSection from visibleLocations (progressive rendering)
  const featuresToShow = useMemo(() => {
    return visibleLocations.map((loc) => ({
      id: loc.id,
      geometry: { type: "Point", coordinates: [loc.longitude, loc.latitude] },
      properties: {
        id: loc.source === "api" ? loc.raw?.id : null,
        name: loc.name,
        name_ne: loc.name_ne,
        type: loc.type,
        description: loc.description,
        address: loc.address,
        source: loc.source === "api" ? "user-submitted" : "geojson",
      },
    }));
  }, [visibleLocations]);

  // Sidebar should only derive user-submitted items from the single filteredLocations list
  const userLocations = useMemo(() => filteredLocations.filter((l) => l.source === "api"), [filteredLocations]);

  // 🔁 Navigate depending on login state
  const handleContactClick = () => {
    if (localStorage.getItem("token")) navigate("/add-location");
    else navigate("/signup");
  };

  // 📍 Focus map on selected sidebar location
  const handleLocationClick = (location) => {
    if (mapRef.current) {
      mapRef.current.setView([location.latitude, location.longitude], 16);
    }
  };

  return (
    <>
      {/* Desktop Layout: Side-by-side (Map + Sidebar) */}
      <div className="hidden md:flex min-h-screen bg-gray-100">
        <Suspense fallback={<MapLoadingFallback />}>
          <MapSection
            featuresToShow={featuresToShow}
            loading={loading}
            fetchError={fetchError}
            mapRef={mapRef}
            currentLanguage={currentLanguage}
          />
        </Suspense>

        <Sidebar
          userLocations={userLocations}
          featuresCount={featuresToShow.length}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          handleLocationClick={handleLocationClick}
          currentLanguage={currentLanguage}
          handleContactClick={handleContactClick}
        />
      </div>

      {/* Mobile Layout: Fullscreen map + bottom sheet overlay */}
      <div className="md:hidden relative w-full h-screen bg-gray-100">
        {/* Fullscreen Map */}
        <div className="absolute inset-0 z-0">
          <Suspense fallback={<MapLoadingFallback />}>
            <MapSection
              featuresToShow={featuresToShow}
              loading={loading}
              fetchError={fetchError}
              mapRef={mapRef}
              currentLanguage={currentLanguage}
            />
          </Suspense>
        </div>

        {/* Floating Toggle Bottom Sheet Button */}
        <button
          onClick={() => setIsMobileSheetOpen(!isMobileSheetOpen)}
          className="absolute bottom-32 right-4 z-30 bg-pink-600 hover:bg-pink-700 text-white rounded-full p-3 shadow-lg transition"
          aria-label="Toggle sidebar"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        {/* Floating Add Location Button */}
        <button
          onClick={handleContactClick}
          className="absolute bottom-4 right-4 z-30 bg-green-600 hover:bg-green-700 text-white rounded-full p-3 shadow-lg transition"
          aria-label="Add location"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>

        {/* Mobile Bottom Sheet Overlay */}
        {isMobileSheetOpen && (
          <div
            className="absolute inset-0 z-20 bg-black bg-opacity-30"
            onClick={() => setIsMobileSheetOpen(false)}
          />
        )}

        {/* Mobile Bottom Sheet */}
        <div
          className={`absolute left-0 right-0 z-40 bg-white rounded-t-2xl shadow-2xl transition-all duration-300 ${
            isMobileSheetOpen ? "bottom-0 h-[60vh]" : "bottom-0 h-20"
          }`}
        >
          {/* Sheet Handle/Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 cursor-pointer" onClick={() => setIsMobileSheetOpen(!isMobileSheetOpen)}>
            <div className="flex-1 flex justify-center">
              <div className="w-12 h-1 bg-gray-300 rounded-full" />
            </div>
          </div>

          {/* Sheet Content - Scrollable */}
          {isMobileSheetOpen && (
            <div className="overflow-y-auto h-[calc(60vh-56px)] px-4 py-4">
              <Sidebar
                userLocations={userLocations}
                featuresCount={featuresToShow.length}
                selectedCategory={selectedCategory}
                setSelectedCategory={setSelectedCategory}
                handleLocationClick={(location) => {
                  handleLocationClick(location);
                  setIsMobileSheetOpen(false);
                }}
                currentLanguage={currentLanguage}
                handleContactClick={handleContactClick}
              />
            </div>
          )}

          {/* Closed Sheet Label */}
          {!isMobileSheetOpen && (
            <div className="px-4 py-2 text-center text-sm text-gray-600 font-medium">
              {featuresToShow.length} {featuresToShow.length === 1 ? "location" : "locations"} • Tap to expand
            </div>
          )}
        </div>
      </div>
    </>
  );
}