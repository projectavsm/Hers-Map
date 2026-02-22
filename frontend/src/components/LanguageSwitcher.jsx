// src/components/LanguageSwitcher.jsx

// Import React (not strictly required in Vite + React 17+, 
// but good practice for clarity and consistency)
import React from "react";

// Import useTranslation hook from react-i18next
// This gives us access to:
// - i18n instance (to change language)
// - current language
import { useTranslation } from "react-i18next";

/**
 * LanguageSwitcher Component
 * ---------------------------
 * Reusable language switch component.
 * 
 * Responsibilities:
 *  - Change global app language using i18n
 *  - Persist selected language in localStorage
 *  - Highlight currently active language
 * 
 * This component does NOT:
 *  - Manage its own language state
 *  - Use custom context
 *  - Duplicate logic from other components
 * 
 * It relies entirely on i18next global state.
 */
export default function LanguageSwitcher() {

  // Access the i18n instance
  // We don't need `t` here because this component only switches language,
  // it does not translate text itself.
  const { i18n } = useTranslation();

  /**
   * changeLanguage
   * --------------
   * Changes the language globally using i18next.
   * Also stores the selected language in localStorage
   * so that it persists after page refresh.
   */
  const changeLanguage = (lang) => {
    i18n.changeLanguage(lang);           // Change language globally
    localStorage.setItem("lang", lang);  // Persist selection
  };

  // Get the currently active language
  const currentLanguage = i18n.language;

  return (
    <div className="flex gap-2">

      {/* English Button */}
      <button
        onClick={() => changeLanguage("en")}
        className={`px-3 py-1 text-sm rounded border transition
          ${currentLanguage === "en"
            ? "bg-pink-600 text-white border-pink-600"
            : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
          }`}
      >
        EN
      </button>

      {/* Nepali Button */}
      <button
        onClick={() => changeLanguage("ne")}
        className={`px-3 py-1 text-sm rounded border transition
          ${currentLanguage === "ne"
            ? "bg-pink-600 text-white border-pink-600"
            : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
          }`}
      >
        ने
      </button>

    </div>
  );
}