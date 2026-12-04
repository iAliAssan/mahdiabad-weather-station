#!/usr/bin/env node
/**
 * Export ALL database records from the local SQLite database to a JSON
 * file — the first half of the safe production migration
 * (SQLite → Supabase/PostgreSQL).
 *
 * Usage:
 *   1. node scripts/export-data.mjs            (reads DATABASE_URL from .env)
 *   2. node scripts/import-data.mjs data-export-XXXX.json
 *
 * The output file contains every row of every model. Nothing is written
 * to the production database here; the original SQLite file is left
 * completely untouched and stays usable until the new deployment has
 * been verified.
 */
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { config } from "dotenv";

config({ path: path.join(process.cwd(), ".env") });

// 1. Make sure the generated client matches the SQLite schema.
const gen = spawnSync(
  process.execPath,
  ["node_modules/prisma/build/index.js", "generate", "--schema", "prisma/schema.prisma"],
  { stdio: "inherit" }
);
if (gen.status) process.exit(gen.status ?? 1);

const { PrismaClient } = await import("@prisma/client");

const db = new PrismaClient({ log: ["error"] });

// FK-safe export order (parents first).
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

const data = { exportedAt: new Date().toISOString(), counts: {}, rows: {} };

for (const model of MODELS) {
  const rows = await db[model].findMany();
  data.rows[model] = rows;
  data.counts[model] = rows.length;
  console.log(`  ${model.padEnd(18)} ${String(rows.length).padStart(6)} rows`);
}

const fileName = `data-export-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
writeFileSync(fileName, JSON.stringify(data));
console.log(`\n✔ Exported to ${fileName}`);
console.log("  The SQLite database was NOT modified.");

await db.$disconnect();
