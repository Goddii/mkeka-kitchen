import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The /api proxy forwards to the Flask backend during development,
// so axios can call relative /api/... URLs with zero CORS friction.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:5001",
        changeOrigin: true,
      },
    },
  },
});
