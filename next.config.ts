import type { NextConfig } from "next";

// "standalone" lets the same build run on Vercel and inside a slim Docker image.
const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // The marketing landing page is a static file in public/landing/ and is served at "/".
  // The app itself lives at "/app" (app/app/page.tsx).
  async rewrites() {
    return { beforeFiles: [{ source: "/", destination: "/landing/index.html" }], afterFiles: [], fallback: [] };
  },
};

export default nextConfig;
