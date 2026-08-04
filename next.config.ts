import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Catches invalid <Link href> at build time rather than at runtime, which
  // matters here because the sidebar is generated from a route catalog.
  typedRoutes: true,
};

export default nextConfig;
