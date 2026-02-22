import React, { useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import L from "leaflet";

// 🎨 Canvas renderer for better performance with many markers
const canvasRenderer = L.canvas({ tolerance: 4 });

function MapSectionComponent({
  featuresToShow,
  loading,
  fetchError,
  mapRef,
  currentLanguage,
}) {
  // Memoize marker elements to prevent unnecessary re-renders
  const markerElements = useMemo(() => {
    return featuresToShow.map((feature, idx) => {
      const englishName = feature.properties?.name;
      const nepaliName = feature.properties?.name_ne;
      const category = feature.properties?.type;
      const description = feature.properties?.description;
      const address = feature.properties?.address;
      const isUserSubmitted = feature.properties?.source === "user-submitted";

      const displayName =
        currentLanguage === "ne"
          ? nepaliName || englishName || "Unnamed location"
          : englishName || nepaliName || "Unnamed location";

      return (
        <Marker
          key={feature.id || idx}
          position={[feature.geometry.coordinates[1], feature.geometry.coordinates[0]]}
          renderer={canvasRenderer}
        >
          <Popup>
            <div className="min-w-[200px]">
              <b className={isUserSubmitted ? "text-pink-600" : ""}>{displayName}</b>

              {isUserSubmitted && (
                <div className="text-xs text-pink-500 font-medium">📍 Community Added</div>
              )}

              {category && (
                <div className="text-xs text-gray-600 font-medium">🏷️ {category}</div>
              )}

              {address && <div className="text-xs text-gray-500">📍 {address}</div>}

              {description && <div className="text-xs text-gray-700 mt-1 italic">{description}</div>}
            </div>
          </Popup>
        </Marker>
      );
    });
  }, [featuresToShow, currentLanguage]);

  return (
    <div className="flex-1 h-72 md:h-screen relative">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white z-10">
          <p className="text-gray-600 text-sm">Loading map data...</p>
        </div>
      )}

      {fetchError && (
        <div className="absolute top-4 left-4 right-4 bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-2 rounded z-10">
          <p className="text-sm">{fetchError}</p>
        </div>
      )}

      {!loading && (
        <MapContainer
          ref={mapRef}
          center={[27.7, 85.32]}
          zoom={13}
          minZoom={12}
          maxZoom={18}
          style={{ height: "100%", width: "100%" }}
          renderer={canvasRenderer}
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MarkerClusterGroup chunkedLoading showCoverageOnHover={false}>
            {markerElements}
          </MarkerClusterGroup>
        </MapContainer>
      )}
    </div>
  );
}

// ✅ Memoize to prevent unnecessary re-renders when parent re-renders
export default React.memo(MapSectionComponent);
