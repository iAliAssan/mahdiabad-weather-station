#!/usr/bin/env node
/**
 * Import a data-export JSON file (see scripts/export-data.mjs) into the
 * production PostgreSQL database (Supabase) — the second half of the
 * safe production migration.
 *
 * SAFETY RULES (do not weaken them):
 *  - ADD-ONLY: rows are inserted with skipDuplicates (INSERT … ON CONFLICT
 *    DO NOTHING). Existing records are NEVER overwritten or deleted.
 *  - No schema changes, no migrations, no resets are run here.
 *  - Record counts are printed before and after for verification.
 *
 * Usage:
 *   1. export DATABASE_URL="postgresql://…pooler.supabase.com:6543/postgres?pgbouncer=true"
 *   2. node scripts/import-data.mjs data-export-XXXX.json
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { config } from "dotenv";

config({ path: path.join(process.cwd(), ".env") });

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/import-data.mjs <data-export-XXXX.json>");
  process.exit(1);
}

const url = process.env.DATABASE_URL?.trim() ?? "";
if (!url || url.startsWith("file:")) {
  console.error(
    "✖ DATABASE_URL must point to the production PostgreSQL database\n" +
      "  (postgresql://…). Refusing to import into SQLite."
  );
  process.exit(1);
}

// 1. Make sure the generated client matches the PostgreSQL schema.
const gen = spawnSync(
  process.execPath,
  ["node_modules/prisma/build/index.js", "generate", "--schema", "prisma/schema.postgres.prisma"],
  { stdio: "inherit" }
);
if (gen.status) process.exit(gen.status ?? 1);

const { PrismaClient } = await import("@prisma/client");
const { PrismaPg } = await import("@prisma/adapter-pg");

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: url, max: 5 }),
  log: ["error"],
});

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

/** JSON round-trip turns DateTime columns into ISO strings — revive them. */
function reviveDates(rows) {
  return rows.map((row) => {
    const out = {};
    for (const [k, v] of Object.entries(row)) {
      out[k] = typeof v === "string" && ISO_DATE_RE.test(v) ? new Date(v) : v;
    }
    return out;
  });
}

const MODELS = [
  "role",
  "permission",
  "rolePermission",
  "admin",
  "adminSession",
  "device",
  "weatherReading",
  "forecastData",
  "apiKey",
  "apiKeyPermission",
  "apiUsageLog",
  "siteSetting",
  "nearbyLocation",
  "systemLog",
  "gallerySubmission",
  "galleryImage",
  "cacheEntry",
  "weatherAlert",
];

console.log("— Record counts BEFORE import —");
const before = {};
for (const model of MODELS) {
  before[model] = await db[model].count();
  console.log(`  ${model.padEnd(18)} ${String(before[model]).padStart(6)} rows`);
}

console.log("\n— Importing (add-only, never overwrites) —");
const data = JSON.parse(readFileSync(file, "utf8"));
for (const model of MODELS) {
  const rows = reviveDates(data.rows[model] ?? []);
  if (rows.length === 0) continue;
  // Chunked createMany + skipDuplicates → ON CONFLICT DO NOTHING.
  for (let i = 0; i < rows.length; i += 500) {
    await db[model].createMany({
      data: rows.slice(i, i + 500),
      skipDuplicates: true,
    });
  }
  console.log(`  ${model.padEnd(18)} ${String(rows.length).padStart(6)} rows offered`);
}

console.log("\n— Record counts AFTER import —");
const after = {};
let mismatches = 0;
for (const model of MODELS) {
  after[model] = await db[model].count();
  const offered = data.counts?.[model] ?? 0;
  // Nothing may be lost, and no more than the offered rows may be added.
  const ok = after[model] >= before[model] && after[model] - before[model] <= offered;
  if (!ok) mismatches++;
  console.log(
    `  ${model.padEnd(18)} ${String(after[model]).padStart(6)} rows  ` +
      `(before ${before[model]}, offered ${offered})`
  );
}

console.log(
  mismatches === 0
    ? "\n✔ Import finished. Verify the counts above, keep the original\n  SQLite file until the new deployment has been fully verified."
    : "\n✖ Some counts look unexpected — review the table above before continuing."
);

await db.$disconnect();
