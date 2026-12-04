/**
 * Prisma client initialization — dual database:
 *
 * 1) PostgreSQL (production — Netlify/Vercel functions, any Node.js host):
 *    the generated client comes from `prisma/schema.postgres.prisma`
 *    (driverAdapters preview) and runs on the pure-JavaScript
 *    @prisma/adapter-pg driver adapter — no Rust query-engine binaries,
 *    so it works on any serverless Node runtime regardless of platform.
 *    The connection string comes from DATABASE_URL (Supabase pooler
 *    recommended). One global client + small pg connection pool,
 *    reused across invocations.
 *
 * 2) SQLite (`next dev`, scripts, tests):
 *    the classic client with the Rust engine is generated from
 *    `prisma/schema.prisma` — the local workflow is unchanged.
 *
 * The two generated clients occupy the same import path
 * (`node_modules/.prisma/client`), so the environment that generates
 * last determines which one runs; `scripts/build.mjs` generates the
 * right one explicitly:
 *   - PRISMA_TARGET=postgres → schema.postgres.prisma (also chosen
 *     automatically on Vercel: VERCEL=1, or NETLIFY=true — see
 *     scripts/build.mjs)
 *   - default → schema.prisma (local dev)
 *
 * The correct branch is chosen at runtime from DATABASE_URL: URLs
 * starting with `file:` go to the classic client, everything else to
 * the driver-adapter client.
 *
 * `db` is a lazy proxy so every existing call site (db.model.findMany…)
 * keeps working unchanged; the client is constructed at first use.
 */
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { isStaticBuildPhase } from "@/lib/env";

/** Small pg pool per serverless instance — protects the Supabase pooler. */
const PG_POOL_MAX = 5;

function resolveConnectionString(): string | null {
  const url = process.env.DATABASE_URL?.trim();
  return url && url !== "" ? url : null;
}

function isSqliteUrl(url: string): boolean {
  return url === ":memory:" || url.startsWith("file:");
}

function createPostgresClient(connectionString: string): PrismaClient {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString, max: PG_POOL_MAX }),
    log: ["error"],
  } as unknown as ConstructorParameters<typeof PrismaClient>[0]) as PrismaClient;
}

function createSqliteClient(): PrismaClient {
  return new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["warn", "error"]
        : ["error"],
  });
}

function getClient(): PrismaClient {
  const g = globalThis as typeof globalThis & { __mwsPrismaNode?: PrismaClient };
  if (g.__mwsPrismaNode) return g.__mwsPrismaNode;

  const connectionString = resolveConnectionString();

  // --- `next build` static generation (no DATABASE_URL on CI/build
  //     machines): fail fast with a clear error instead of letting
  //     Prisma throw its generic "Environment variable not found".
  //     Callers that legitimately render at build time (root layout /
  //     404) catch this and fall back to defaults; everything else is
  //     force-dynamic and only ever runs at runtime. ---
  if (!connectionString) {
    if (isStaticBuildPhase()) {
      throw new Error(
        "Database is not available during static generation (build phase): " +
          "this app serves all routes at runtime. In production (Netlify/Vercel) " +
          "set the DATABASE_URL environment variable — see docs/DEPLOYMENT.md."
      );
    }
    throw new Error(
      "Missing required environment variable: DATABASE_URL. " +
        "Copy .env.example to .env and fill it in. See docs/DEPLOYMENT.md."
    );
  }

  if (isSqliteUrl(connectionString)) {
    // --- Local dev / scripts: classic client (Rust engine, SQLite). ---
    g.__mwsPrismaNode = createSqliteClient();
  } else {
    // --- Production (Netlify/Vercel functions / any Node host): pure-JS pg
    //     driver adapter, one global client with a small pool. ---
    g.__mwsPrismaNode = createPostgresClient(connectionString);
  }
  return g.__mwsPrismaNode;
}

/**
 * Lazy proxy: defers client construction to the first property access
 * (which happens inside a request handler). This preserves the
 * synchronous `db.model.…` API.
 */
export const db: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getClient();
    const value = Reflect.get(client, prop);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

if (process.env.NODE_ENV !== "production") {
  // Keep a dev reference so hot-reload in `next dev` reuses the client.
  const g = globalThis as typeof globalThis & { prisma?: unknown };
  g.prisma = db;
}
