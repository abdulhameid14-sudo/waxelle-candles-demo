import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next doesn't emit client-side source maps for production builds by
  // default — Lighthouse's valid-source-maps audit still fails against a
  // real `next build` for this reason (verified; the audit's original
  // "expected to resolve automatically" assumption was wrong). Trade-off
  // is a larger deploy artifact and .map files being publicly fetchable
  // unless separately blocked at the CDN/server layer — worth it here for
  // being able to debug production issues from real stack traces.
  productionBrowserSourceMaps: true,
};

export default nextConfig;
