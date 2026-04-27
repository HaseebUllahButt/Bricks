import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Empty turbopack config can help silence some warnings in dev
  turbopack: {},
};

/**
 * Configure Serwist (PWA) only for production builds.
 * Serwist requires Webpack plugins which are not supported by Turbopack.
 * By keeping it in this conditional block, development remains fast by using Turbopack.
 */
const config = async () => {
  if (process.env.NODE_ENV === "production") {
    const withSerwistInit = (await import("@serwist/next")).default;
    const withSerwist = withSerwistInit({
      swSrc: "src/app/sw.ts",
      swDest: "public/sw.js",
    });
    return withSerwist(nextConfig);
  }
  return nextConfig;
};

export default config();
