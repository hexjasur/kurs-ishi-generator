import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "./",
  // Port o'zgarmasligi shart: IndexedDB manzilga (portga) bog'langan,
  // boshqa portda ochilsa, saqlangan ishlar ko'rinmay qoladi.
  server: { port: 5173, strictPort: true },
  preview: { port: 5173, strictPort: true },
  build: { chunkSizeWarningLimit: 1500 },
});
