import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Remove "export" so API routes can work in dev and build
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
