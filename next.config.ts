import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // No `output: "standalone"` — serverless hosts (Netlify's native
  // Next.js runtime, Vercel) build with the default output and package
  // functions themselves. (Local `next start` also uses the default output.)
  // Prisma must stay external to the Next server bundle so the generated
  // client's package conditions resolve correctly (driver-adapter client
  // from prisma/schema.postgres.prisma in production builds).
  serverExternalPackages: ["@prisma/client", ".prisma/client", "sharp"],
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
  // serverless functions crash with "Cannot find module
  // '.prisma/client/default'" at boot, even though the build succeeded.
  outputFileTracingIncludes: {
    "/**": ["./node_modules/.prisma/**/*"],
  },
};

export default nextConfig;
