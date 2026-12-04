#!/usr/bin/env node
/**
 * Target-aware `prisma generate` wrapper used by the `build` script.
 *
 * The app supports two databases; the generated Prisma client must
 * match the target runtime:
 *
 *  - PRISMA_TARGET=postgres (Netlify / any Node.js production host):
 *    prisma/schema.postgres.prisma — driver-adapter client
 *    (previewFeatures = ["driverAdapters"]) that runs on the pure-JS
 *    @prisma/adapter-pg adapter. No Rust query-engine binaries, so it
 *    works on any serverless Node runtime.
 *
 *  - Default (local dev, scripts, tests): prisma/schema.prisma —
 *    classic client with the Rust engine for the SQLite dev DB.
 *
 * Netlify sets PRISMA_TARGET=postgres via netlify.toml
 * ([build.environment]); local `bun run build` / `npm run build`
 * defaults to the SQLite client unless the variable is set.
 */
import { spawnSync } from "node:child_process";

const postgres = process.env.PRISMA_TARGET === "postgres";
const schema = postgres
  ? "prisma/schema.postgres.prisma"
  : "prisma/schema.prisma";

console.log(
  `> prisma generate --schema ${schema}${postgres ? "  (PostgreSQL target)" : ""}`
);
// Run the locally installed Prisma CLI directly (no npx round-trip).
const res = spawnSync(
  process.execPath,
  [new URL("../node_modules/prisma/build/index.js", import.meta.url).pathname, "generate", "--schema", schema],
  { stdio: "inherit" }
);
if (res.status) process.exit(res.status ?? 1);
