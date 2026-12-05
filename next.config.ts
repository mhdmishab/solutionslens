import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  eslint: {
    // ESLint is not installed in Phase 1 to keep dependencies minimal.
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
