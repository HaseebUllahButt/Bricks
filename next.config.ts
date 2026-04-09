import type { NextConfig } from "next";

const nextConfig: NextConfig = {};

// Only apply Serwist (PWA/Service Worker) during production builds.
// In dev, we skip it entirely so Turbopack can run without webpack plugin conflicts,
// which cuts dev-mode RAM usage significantly.
if (process.env.NODE_ENV === "production") {
  // Dynamic require so the import doesn't affect the dev bundle at all
  const withSerwistInit = require("@serwist/next").default;
  const withSerwist = withSerwistInit({
    swSrc: "src/app/sw.ts",
    swDest: "public/sw.js",
  });
  module.exports = withSerwist(nextConfig);
} else {
  module.exports = nextConfig;
}
