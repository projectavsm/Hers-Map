// vite.config.js

export default {
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'leaflet-bundle': ['leaflet', 'react-leaflet', 'leaflet.markercluster', 'react-leaflet-cluster'],
        },
      },
    },
  },
  server: {
    allowedHosts: [
      "e787f361499c.ngrok-free.app", // <--- put your CURRENT ngrok host here!
      "localhost"
    ],
  },
};
