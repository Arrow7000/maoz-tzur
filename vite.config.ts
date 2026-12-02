/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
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
