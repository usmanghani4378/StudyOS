import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // better-sqlite3 is a native module; keep it out of the bundler.
  serverExternalPackages: ["better-sqlite3"],
  // typedRoutes disabled: Next 15.5's generated types cannot express
  // dynamic segments (`/subjects/${id}` fails inference through SafeSlug),
  // which Phase 1 needs. Revisit on the next major upgrade — see ADR-011.
  typedRoutes: false,
  // Allow the sandbox preview proxy host in dev. Wildcard subdomains are
  // supported; the sandbox id is dynamic.
  allowedDevOrigins: ["*.e2b.app"],
  // Production verification builds must never write into the same directory
  // the dev server is serving from — that corrupts the dev chunk manifests
  // ("Cannot find module './NNN.js'"). `npm run build:check` sets
  // NEXT_DIST_DIR to isolate itself. Plain `next build` (real deployments)
  // keeps the default .next.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
};

export default nextConfig;
