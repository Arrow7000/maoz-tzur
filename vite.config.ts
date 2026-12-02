/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    // Deep import used by the city picker: pre-bundle it with @hebcal/core so
    // dev doesn't hit a mid-session re-optimise ("504 Outdated Optimize Dep")
    include: ["@hebcal/core", "@hebcal/core/dist/esm/cities.json"],
  },
  build: {
    // Everything in public/ (favicons, css, fonts, site.webmanifest, _redirects)
    // is copied as-is into the output dir.
    outDir: "dist",
  },
  test: {
    environment: "jsdom",
    // Date handling in tests should not depend on the machine's timezone.
    env: { TZ: "UTC" },
  },
});
