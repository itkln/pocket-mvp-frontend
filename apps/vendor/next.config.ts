import path from "node:path";
import type { NextConfig } from "next";

const workspaceRoot = path.resolve(__dirname, "../..");

// The same in both apps: the running image has only apps/, so a shared file is not available here.
// No other site may show the pages in a frame, and links with one-time tokens (password reset,
// invitations) are never passed on to other sites.
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: workspaceRoot,
  poweredByHeader: false,
  turbopack: { root: workspaceRoot },
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  // Ukrainian used to live under /uk; the query string is carried over automatically.
  redirects: async () => [{ source: "/uk/:path*", destination: "/ua/:path*", permanent: false }],
};

export default nextConfig;
