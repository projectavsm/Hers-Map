import React, { useMemo } from "react";
import LanguageSwitcher from "./LanguageSwitcher";

// 📍 Memoized location item to prevent unnecessary re-renders in the list
const LocationItem = React.memo(function LocationItem({
  location,
  currentLanguage,
  onLocationClick,
}) {
  return (
    <li
      className="border border-pink-100 p-3 rounded-lg bg-pink-50 hover:bg-pink-200 transition cursor-pointer"
      onClick={() => onLocationClick(location)}
    >
      <div className="font-medium text-pink-700">
        {currentLanguage === "ne" ? location.name_ne || location.name : location.name}
      </div>
      <div className="text-sm text-gray-600">{location.resource_type || "General"}</div>
      <div className="text-xs text-gray-500">{location.address || "Address not provided"}</div>
    </li>
  );
});

function SidebarComponent({
  userLocations,
  featuresCount,
  selectedCategory,
  setSelectedCategory,
  handleLocationClick,
  currentLanguage,
  handleContactClick,
}) {
  // Memoize the list of location items
  const locationItems = useMemo(() => {
    return userLocations.map((location) => (
      <LocationItem
        key={location.id}
        location={location}
        currentLanguage={currentLanguage}
        onLocationClick={handleLocationClick}
      />
    ));
  }, [userLocations, currentLanguage, handleLocationClick]);

  return (
    <aside className="w-full md:w-1/3 bg-white shadow-xl z-20 p-5 overflow-auto">
      <div className="mb-4">
        <LanguageSwitcher />
      </div>

      <select
        value={selectedCategory}
        onChange={(e) => setSelectedCategory(e.target.value)}
        className="border border-pink-300 rounded px-3 py-1 text-sm mb-4"
      >
        <option value="All">Show All</option>
        <option value="Pads">Pads</option>
        <option value="Sanitary Kits">Sanitary Kits</option>
        <option value="Pads/Tampons">Pads/Tampons</option>
        <option value="Restrooms">Restrooms</option>
        <option value="Emergency Supplies">Emergency Supplies</option>
      </select>

      <div className="mb-4 p-3 bg-pink-50 rounded-lg">
        <div className="text-sm text-gray-600">Showing {featuresCount} locations</div>
        {userLocations.length > 0 && (
          <div className="text-xs text-pink-600">📍 {userLocations.length} community-added locations</div>
        )}
      </div>

      <h3 className="text-lg font-semibold mb-4 text-pink-600">Community Resources</h3>

      {userLocations.length > 0 ? (
        <ul className="space-y-4">
          {locationItems}
        </ul>
      ) : (
        <div className="text-sm text-gray-500 italic p-4 border border-gray-200 rounded-lg">No community resources available yet.</div>
      )}

      <div className="mt-6 text-sm text-center text-gray-400">
        Want to add or update a location?{' '}
        <button type="button" className="text-pink-600 underline bg-transparent border-none p-0" onClick={handleContactClick}>
          Contact us!
        </button>
      </div>
    </aside>
  );
}

// ✅ Memoize to prevent unnecessary re-renders when parent re-renders
export default React.memo(SidebarComponent);
