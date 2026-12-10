import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A self-contained server for the Docker image (deploy/Dockerfile).
  output: "standalone",
  // Transfer screenshots go up to 3 MB through a server action (default limit is 1 MB).
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // Cache Components is off for the MVP: every merchant page is per-request data.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [],
  },
};

export default nextConfig;
