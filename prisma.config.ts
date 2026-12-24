import "dotenv/config";

import { defineConfig } from "prisma/config";

// Prisma CLI commands (migrate deploy, migrate status, db seed) must use
// DATABASE_URL pointing to Supabase's Direct connection (port 5432) or
// Supavisor Session Mode pooler (port 5432, IPv4-compatible) — never
// Supavisor Transaction Mode (port 6543).
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node prisma/seed.mjs",
  },
  datasource: {
    url: process.env.DATABASE_URL ?? "",
  },
});
