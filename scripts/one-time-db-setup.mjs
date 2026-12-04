#!/usr/bin/env node
/**
 * ONE-TIME production database initialization for the Supabase/PostgreSQL
 * database. Run by a temporary Netlify build command (the DATABASE_URL
 * secret is only available inside the Netlify build environment).
 *
 * Sequence:
 *   1. `prisma db push` against the SESSION pooler (port 5432 substituted
 *      from DATABASE_URL) — session mode supports the statement/locking
 *      behavior the Prisma CLI needs; the transaction pooler (6543) can
 *      hang the CLI. Falls back to the stored URL. Hard SIGKILL timeouts
 *      so nothing can hang the build.
 *   2. The two idempotent seeds (roles/permissions, nearby locations)
 *      via tsx, against the session pooler. Upserts only — nothing is
 *      deleted or overwritten.
 *
 * Exit codes (visible in the Netlify deploy error message):
 *   11 = DATABASE_URL missing or not a postgres URL
 *   12 = prisma db push failed on both URLs
 *   13 = seed-roles-postgres failed
 *   14 = seed-nearby-postgres failed
 */
import { spawnSync } from "node:child_process";

const prismaBin = new URL("../node_modules/prisma/build/index.js", import.meta.url).pathname;

const DATABASE_URL = process.env.DATABASE_URL || "";
if (!DATABASE_URL.startsWith("postgres")) {
  console.error("✗ DATABASE_URL is missing or not a postgres connection string.");
  process.exit(11);
}

/** Mask credentials in a URL for logging. */
function masked(url) {
  try {
    const u = new URL(url);
    return `${u.protocol}//${u.username || "user"}:***@${u.hostname}:${u.port}${u.pathname}`;
  } catch {
    return "(unparsable URL)";
  }
}

console.log("DATABASE_URL (masked):", masked(DATABASE_URL));
const sessionUrl = DATABASE_URL.includes(":6543")
  ? DATABASE_URL.replace(":6543", ":5432")
  : DATABASE_URL;
console.log("Session pooler URL (masked):", masked(sessionUrl));

/** spawnSync wrapper with a hard SIGKILL timeout (hang-proof). */
function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, {
    stdio: "inherit",
    killSignal: "SIGKILL",
    ...opts,
  });
  if (res.error) {
    console.error(`  (spawn error: ${res.error.message})`);
    return -1;
  }
  if (res.signal) {
    console.error(`  (killed by ${res.signal} — timeout reached)`);
  }
  return res.status ?? -1;
}

// --- Stage 1: prisma db push (non-destructive; refuses destructive
//     changes by design because --accept-data-loss is NOT passed).
//     `db push` has no --url flag in Prisma 6 — the URL is passed via
//     the DATABASE_URL environment variable the schema reads. ---
console.log("→ prisma db push (session pooler 5432)…");
let code = run(
  process.execPath,
  [prismaBin, "db", "push", "--schema", "prisma/schema.postgres.prisma",
   "--skip-generate"],
  { env: { ...process.env, DATABASE_URL: sessionUrl }, timeout: 180000 },
);
if (code !== 0) {
  console.log(`→ db push exited ${code} on 5432 — retrying with the stored URL…`);
  code = run(
    process.execPath,
    [prismaBin, "db", "push", "--schema", "prisma/schema.postgres.prisma",
     "--skip-generate"],
    { env: { ...process.env, DATABASE_URL }, timeout: 150000 },
  );
}
if (code !== 0) {
  console.error(`✗ prisma db push failed on both URLs (last exit ${code}).`);
  process.exit(12);
}
console.log("✓ schema is in sync with prisma/schema.postgres.prisma");

// --- Stage 2: idempotent seeds (upserts only) ---
const seedEnv = { ...process.env, DATABASE_URL: sessionUrl };
const seeds = [
  ["scripts/seed-roles-postgres.ts", 240000, 13],
  ["scripts/seed-nearby-postgres.ts", 120000, 14],
];
for (const [script, timeout, exitCode] of seeds) {
  console.log(`→ seed: ${script}…`);
  code = run("npx", ["--yes", "tsx", script], { timeout, env: seedEnv });
  if (code !== 0) {
    console.error(`✗ seed failed: ${script} (exit ${code})`);
    process.exit(exitCode);
  }
  console.log(`✓ ${script}`);
}

console.log("✓ one-time database setup finished successfully");
