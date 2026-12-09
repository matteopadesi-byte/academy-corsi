import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // In sviluppo le chiamate a /api vanno all'API su localhost:3000.
    // Così il browser vede tutto sulla stessa origine e il CORS non serve.
    proxy: {
      "/api": "http://localhost:3000",
    },
  },
});
