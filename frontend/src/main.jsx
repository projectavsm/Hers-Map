// src/main.jsx
import React from "react";
import "./i18n"; // Import the i18n configuration
import ReactDOM from "react-dom/client";
import App from "./App";
import { BrowserRouter } from "react-router-dom";
import "./assets/styles/fonts.css"; // fonts.css
import "./assets/styles/tailwind.css"; // or main styles
import "leaflet/dist/leaflet.css";
 
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
