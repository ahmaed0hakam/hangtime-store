import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const API_PORT = process.env.API_PORT ?? "3001";

export default defineConfig({
  // GitHub Pages serves the demo from /<repo>/, set by VITE_BASE in the deploy workflow.
  base: process.env.VITE_BASE ?? "/",
  plugins: [react()],
  server: {
    proxy: { "/api": `http://localhost:${API_PORT}` },
  },
});
