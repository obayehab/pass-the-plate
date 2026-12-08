import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In development, requests to /api, /uploads and /ws are forwarded to the backend on port 4000.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://localhost:4000",
      "/uploads": "http://localhost:4000",
      "/ws": { target: "ws://localhost:4000", ws: true },
    },
  },
  test: { environment: "jsdom", setupFiles: "./tests/setup.js", globals: true },
});
