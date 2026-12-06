import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server build for the Docker image that runs on Google Cloud Run.
  output: "standalone",
  poweredByHeader: false,
};

export default nextConfig;
