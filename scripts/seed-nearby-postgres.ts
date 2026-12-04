/**
 * Seed default nearby locations for the comparison feature — PostgreSQL variant.
 *
 * Counterpart of scripts/seed-nearby.ts for the Supabase/PostgreSQL database.
 * Runs against the production DATABASE_URL with the pure-JS pg driver adapter
 * (same pattern as seed-roles-postgres.ts), so it works on any Node host.
 *
 * Coordinates verified via the Open-Meteo geocoding API
 * (https://geocoding-api.open-meteo.com/v1/search). Admins can
 * rename / re-coordinate / disable these any time from the admin
 * panel (مناطق اطراف) — this seed only provides sensible defaults.
 * Idempotent: re-running only refreshes names/coordinates/order.
 *
 * Usage (bun can import TS directly):
 *   DATABASE_URL="postgresql://…pooler.supabase.com:6543/postgres" \
 *     bun scripts/seed-nearby-postgres.ts
 */
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString || !connectionString.startsWith("postgres")) {
  console.error("DATABASE_URL must be set to the PostgreSQL (pooler) connection string.");
  process.exit(1);
}

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString, maxUses: 1 }),
  log: ["error"],
} as ConstructorParameters<typeof PrismaClient>[0]);

/** [slug, Persian name, latitude, longitude, sortOrder] — verified coordinates. */
const LOCATIONS: [string, string, number, number, number][] = [
  ["bandar-abbas", "بندرعباس", 27.1865, 56.2808, 1],
  ["qeshm", "قشم", 26.9492, 56.2691, 2],
  ["minab", "میناب", 27.13104, 57.08716, 3],
];

async function main() {
  for (const [slug, name, lat, lon, order] of LOCATIONS) {
    await db.nearbyLocation.upsert({
      where: { slug },
      create: {
        slug,
        name,
        latitude: lat,
        longitude: lon,
        sortOrder: order,
        isActive: true,
      },
      update: { name, latitude: lat, longitude: lon, sortOrder: order },
    });
    console.log(`✓ ${name} (${slug}) — ${lat}, ${lon}`);
  }
  console.log("Done. این موارد از پنل مدیریت قابل ویرایش هستند.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
