import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";

const globalForPrisma = globalThis as typeof globalThis & {
  pgPool?: Pool;
  prisma?: PrismaClient;
};

function getRuntimeConnectionString() {
  // Prefer Supabase's Supavisor Transaction Mode pooler (port 6543) for
  // serverless Next.js runtime; fall back to DATABASE_URL (direct/session)
  // only when DATABASE_URL_POOLED is not configured.
  const connectionString =
    process.env.DATABASE_URL_POOLED?.trim() ||
    process.env.DATABASE_URL?.trim();

  if (!connectionString) {
    throw new Error(
      "DATABASE_URL_POOLED or DATABASE_URL must be configured before using the database.",
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(connectionString);
  } catch {
    throw new Error(
      "The configured database connection string is not a valid URL.",
    );
  }

  if (parsed.protocol !== "postgresql:" && parsed.protocol !== "postgres:") {
    throw new Error(
      "The configured database connection string must use the postgresql:// protocol.",
    );
  }

  return connectionString;
}

function getPool() {
  if (!globalForPrisma.pgPool) {
    const connectionString = getRuntimeConnectionString();

    globalForPrisma.pgPool = new Pool({
      connectionString,
      // Keep per-instance pools small for serverless/Next.js execution behind
      // Supabase's Supavisor pooler so concurrent lambdas do not exhaust limits.
      max: process.env.NODE_ENV === "production" ? 5 : 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });

    globalForPrisma.pgPool.on("error", (error) => {
      // Log only the error message to avoid ever exposing connection strings.
      console.error("PostgreSQL pool error:", error.message);
    });
  }

  return globalForPrisma.pgPool;
}

function createPrismaClient() {
  const pool = getPool();
  // PrismaPg v7 leaves statementNameGenerator undefined by default, so named
  // prepared statements are not cached — safe for Supavisor Transaction Mode.
  const adapter = new PrismaPg(pool, {
    onPoolError: (error) => {
      console.error("Prisma PostgreSQL adapter pool error:", error.message);
    },
  });

  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

export function getDb() {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrismaClient();
  }

  return globalForPrisma.prisma;
}
