import React from "react";
import Navbar from "./components/Navbar";
import AppRoutes from "./routes";
import { AuthProvider } from "./context/AuthContext";

function App() {
  return (
    <AuthProvider>
      <Navbar />
      <main className="p-4">
        <AppRoutes />
      </main>
    </AuthProvider>
  );
}

export default App;
