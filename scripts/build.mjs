#!/usr/bin/env node
/**
 * Target-aware `prisma generate` wrapper used by the `build` script.
 *
 * The app supports two databases; the generated Prisma client must
 * match the target runtime:
 *
 *  - Production (Netlify / Vercel / any Node.js host):
 *    prisma/schema.postgres.prisma — driver-adapter client
 *    (previewFeatures = ["driverAdapters"]) that runs on the pure-JS
 *    @prisma/adapter-pg adapter. No Rust query-engine binaries, so it
 *    works on any serverless Node runtime.
 *
 *  - Default (local dev, scripts, tests): prisma/schema.prisma —
 *    classic client with the Rust engine for the SQLite dev DB.
 *
 * The PostgreSQL target is chosen when ANY of these hold:
 *  - PRISMA_TARGET=postgres (explicit — set by netlify.toml on Netlify)
 *  - VERCEL=1 (Vercel injects this into every build automatically)
 *  - NETLIFY=true (defensive fallback; netlify.toml already sets
 *    PRISMA_TARGET)
 * Local `bun run build` / `npm run build` defaults to the SQLite
 * client unless one of the above is set.
 */
import { spawnSync } from "node:child_process";

const postgres =
  process.env.PRISMA_TARGET === "postgres" ||
  process.env.VERCEL === "1" ||
  process.env.NETLIFY === "true";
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
