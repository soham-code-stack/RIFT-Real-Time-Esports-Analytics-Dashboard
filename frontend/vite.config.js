import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
  build: {
    // Never ship source maps in the production build — they're only useful
    // for local debugging and otherwise expose your original source.
    sourcemap: false,
    rollupOptions: {
      output: {
        // Split heavy, rarely-changing libraries into their own cacheable
        // chunks instead of one large bundle, so a browser that already has
        // "vendor-react" cached doesn't re-download it every deploy, and the
        // initial load only pays for what a given page actually needs.
        manualChunks: {
          "vendor-react": ["react", "react-dom", "react-router-dom"],
          "vendor-charts": ["recharts"],
          "vendor-utils": ["axios", "pusher-js", "lucide-react"],
        },
      },
    },
  },
});
