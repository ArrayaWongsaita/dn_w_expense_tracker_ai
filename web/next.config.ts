import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* ตัวเลือก config ใส่ตรงนี้ */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
