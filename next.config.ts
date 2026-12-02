import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Hide the floating Next.js dev-tools button ("N" chip) — it
  // overlapped the mobile bottom navigation on preview deployments.
  devIndicators: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // Prisma's generated client (node_modules/.prisma/client) is produced at
  // build time by `prisma generate` and required at runtime through
  // @prisma/client's stub entry points. Next's output file tracing cannot
  // statically discover it, so it must be included explicitly — otherwise
  // the standalone server crashes with "Cannot find module
  // '.prisma/client/default'" at boot, even though the build succeeded.
  // This also pulls in the native query-engine binaries the client loads.
  outputFileTracingIncludes: {
    "/**": ["./node_modules/.prisma/**/*"],
  },
};

export default nextConfig;
