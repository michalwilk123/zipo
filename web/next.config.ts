import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const nextConfig: NextConfig = {
  experimental: {
    reactCompiler: true,
  },
  turbopack: {},
};

// Only apply PWA wrapper in production to avoid Webpack/Turbopack conflicts in dev
const withPWA =
  process.env.NODE_ENV === "production"
    ? withPWAInit({
        dest: "public",
        register: true,
        cacheOnFrontEndNav: true,
        aggressiveFrontEndNavCaching: true,
        reloadOnOnline: true,
        workboxOptions: {
          disableDevLogs: true,
          skipWaiting: true,
        },
      })
    : (config: NextConfig) => config;

export default withPWA(nextConfig);
