import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Server Components are the default in the App Router — we rely on that
  // default rather than opting components in individually. Anything under
  // src/features/**/components that needs interactivity is explicitly
  // marked "use client" at the top of the file; everything else stays
  // server-rendered and never ships its JS to the browser.
  typedRoutes: true,
};

export default nextConfig;
