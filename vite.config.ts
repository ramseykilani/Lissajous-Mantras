import { defineConfig } from "vite";

export default defineConfig({
  root: ".",
  // One release can live at /, /mantras/ or a local preview subdirectory.
  base: "./",
  publicDir: "public",
  build: {
    rollupOptions: {
      input: { studio: "index.html" },
      // Cache the growing text, IPA and source catalogue independently of the player.
      output: { manualChunks: { readings: ["./src/phonetics/recitations.ts", "./src/phonetics/sources.ts"] } },
    },
  },
});
