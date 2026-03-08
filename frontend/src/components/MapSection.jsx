import React, { useMemo, useState, useEffect, useRef, useCallback } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import L from "leaflet";

// services
import { getLocationReviews } from "../services/reviewApi";

// 🎨 Canvas renderer for better performance with many markers
const canvasRenderer = L.canvas({ tolerance: 4 });

function MapSectionComponent({
  featuresToShow,
  loading,
  fetchError,
  mapRef,
  currentLanguage,
}) {
  // Mobile detection (local to this component)
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Cache for full review data (ref to avoid forcing marker re-renders)
  const reviewCacheRef = useRef({});

  // Active detail shown after marker click (either popup on desktop or bottom sheet on mobile)
  // shape: { id, position: [lat, lng], data }
  const [activeDetail, setActiveDetail] = useState(null);

  // Prevent background scroll when mobile bottom sheet is open
  useEffect(() => {
    if (isMobile && activeDetail) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobile, activeDetail]);

  // Fetch reviews lazily for a location id using service helper
  const fetchReviews = useCallback(async (locationId) => {
    // check cache first
    if (reviewCacheRef.current[locationId]) {
      return reviewCacheRef.current[locationId];
    }

    try {
      const payload = await getLocationReviews(locationId);
      reviewCacheRef.current[locationId] = payload;
      return payload;
    } catch (err) {
      console.error("Error fetching reviews for", locationId, err);
      throw err;
    }
  }, []);
  // Deduplicate incoming features to avoid duplicate-key warnings
  const uniqueLocations = useMemo(() => {
    const map = new Map();
    (featuresToShow || []).forEach((loc, idx) => {
      // choose a stable id from properties if available
      const key = loc?.properties?.id != null ? loc.properties.id : loc.id || idx;
      if (!map.has(key)) {
        map.set(key, loc);
      }
    });
    const arr = Array.from(map.values());
    // console.log("Location IDs:", arr.map(l => l?.properties?.id || l.id));
    return arr;
  }, [featuresToShow]);

  // Memoize marker elements to prevent unnecessary re-renders
  const markerElements = useMemo(() => {
    return uniqueLocations.map((feature, idx) => {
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

      // Lightweight preview values (may be undefined)
      const rating = feature.properties?.rating;
      const reviewCount = feature.properties?.reviewCount || feature.properties?.reviews_count;
      const itemCount = feature.properties?.itemCount || feature.properties?.items_count;

      // Event handlers for this marker.
      // We keep handlers simple and attach them only when needed (no hover on mobile)
      const eventHandlers = {};

      if (!isMobile) {
        // Desktop: enable hover preview
        eventHandlers.mouseover = (e) => {
          try {
            e.target.openPopup();
          } catch (err) {
            // ignore
          }
        };

        eventHandlers.mouseout = (e) => {
          try {
            e.target.closePopup();
          } catch (err) {
            // ignore
          }
        };
      }

      // Click handler: fetch full reviews lazily and show detailed view
      eventHandlers.click = async (e) => {
        // Use only the numeric DB id stored in properties
        const dbId = feature?.properties?.id;
        const position = [feature.geometry.coordinates[1], feature.geometry.coordinates[0]];

        // Guard: ensure id is a valid number
        if (!dbId || typeof dbId !== "number") {
          console.warn("Invalid DB ID for feature:", feature);
          return;
        }

        // Temporary debug log
        console.log("Fetching reviews for DB ID:", dbId);

        try {
          let data = reviewCacheRef.current[dbId];
          if (!data) {
            data = await fetchReviews(dbId);
            // cache already set inside fetchReviews
          }

          // Open detailed view (desktop popup or mobile bottom sheet)
          setActiveDetail({ id: dbId, position, data, meta: { name: displayName, rating, reviewCount, itemCount } });
        } catch (err) {
          // If fetch fails, still open minimal detail with an error message
          setActiveDetail({ id: dbId, position, data: null, error: err.message, meta: { name: displayName } });
        }
      };

      return (
        <Marker
          key={`location-${feature.properties?.id ?? feature.id ?? idx}`}
          position={[feature.geometry.coordinates[1], feature.geometry.coordinates[0]]}
          renderer={canvasRenderer}
          eventHandlers={eventHandlers}
        >
          {/* Lightweight hover preview: small, static JSX only. No heavy lists or nested components. */}
          <Popup>
            <div className="min-w-[220px]">
              <div className="font-medium truncate">{displayName}</div>

              <div className="text-xs text-gray-600 mt-1">
                {rating !== undefined && (
                  <span className="mr-2">⭐ {rating}</span>
                )}
                {reviewCount !== undefined && (
                  <span className="mr-2">💬 {reviewCount}</span>
                )}
                {itemCount !== undefined && (
                  <span>📦 {itemCount}</span>
                )}
              </div>
            </div>
          </Popup>
        </Marker>
      );
    });
  }, [uniqueLocations, currentLanguage]);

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

          {/* Controlled popup for detailed view on desktop. Render outside markers so marker memoization is unaffected. */}
          {!isMobile && activeDetail && activeDetail.position && (
            <Popup
              position={activeDetail.position}
              onClose={() => setActiveDetail(null)}
            >
              <div className="min-w-[260px] max-w-sm">
                <div className="font-semibold mb-1">{activeDetail.meta?.name}</div>

                {activeDetail.meta?.rating !== undefined && (
                  <div className="text-sm">⭐ {activeDetail.meta.rating}</div>
                )}

                {activeDetail.error && (
                  <div className="text-xs text-red-600">Error: {activeDetail.error}</div>
                )}

                {/* Full review data (lazy-loaded) - limit rendering to avoid heavy UI inside popup */}
                {activeDetail.data ? (
                  <div className="text-xs text-gray-700 mt-2">
                    <div className="font-medium">Reviews ({activeDetail.data.reviews?.length || 0})</div>
                    <ul className="mt-1 list-disc ml-4 max-h-40 overflow-auto text-xs">
                      {activeDetail.data.reviews?.slice(0, 5).map((r, i) => (
                        <li key={r.id || i} className="mb-1">{r.summary || r.comment || r.text}</li>
                      ))}
                      {activeDetail.data.reviews && activeDetail.data.reviews.length > 5 && (
                        <li className="italic">And more…</li>
                      )}
                    </ul>
                  </div>
                ) : (
                  !activeDetail.error && <div className="text-xs text-gray-500 mt-2">Loading details…</div>
                )}
              </div>
            </Popup>
          )}
        </MapContainer>
      )}

      {/* Mobile bottom sheet for detailed view */}
      {isMobile && activeDetail && (
        <div className="fixed left-0 right-0 bottom-0 z-40">
          <div className="fixed inset-0 bg-black bg-opacity-30" onClick={() => setActiveDetail(null)} />
          <div className="relative bg-white rounded-t-2xl shadow-lg animate-slideUp max-h-[70vh] overflow-auto">
            <div className="px-4 py-3 border-b flex items-center justify-between">
              <div className="font-semibold">{activeDetail.meta?.name}</div>
              <button className="text-gray-600" onClick={() => setActiveDetail(null)}>Close</button>
            </div>

            <div className="p-4">
              {activeDetail.error && (
                <div className="text-sm text-red-600">Error: {activeDetail.error}</div>
              )}

              {!activeDetail.data && !activeDetail.error && (
                <div className="text-sm text-gray-600">Loading details…</div>
              )}

              {activeDetail.data && (
                <div>
                  <div className="text-sm text-gray-700 mb-2">Rating: {activeDetail.meta?.rating ?? "—"}</div>

                  <div className="mb-3">
                    <div className="font-medium">Items</div>
                    <ul className="list-disc ml-5 text-sm">
                      {(activeDetail.data.items || []).map((it, i) => (
                        <li key={i}>{it.name || it.title}</li>
                      ))}
                      {(!activeDetail.data.items || activeDetail.data.items.length === 0) && (
                        <li className="text-xs text-gray-500">No items listed</li>
                      )}
                    </ul>
                  </div>

                  <div>
                    <div className="font-medium">Reviews</div>
                    <div className="mt-2 space-y-3">
                      {(activeDetail.data.reviews || []).map((r, i) => (
                        <div key={r.id || i} className="p-2 border rounded text-sm">
                          <div className="text-xs text-gray-600">{r.user || r.author}</div>
                          <div className="mt-1">{r.comment || r.text || r.summary}</div>
                        </div>
                      ))}
                      {(activeDetail.data.reviews || []).length === 0 && (
                        <div className="text-xs text-gray-500">No reviews yet</div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ✅ Memoize to prevent unnecessary re-renders when parent re-renders
export default React.memo(MapSectionComponent);
