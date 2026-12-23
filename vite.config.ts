import { defineConfig } from "vite";

export default defineConfig({
  root: ".",
  // One release can live at /, /mantras/ or a local preview subdirectory.
  base: "./",
  publicDir: "public",
  build: {
    rollupOptions: {
      input: { studio: "index.html", classic: "classic/index.html" },
    },
  },
});
