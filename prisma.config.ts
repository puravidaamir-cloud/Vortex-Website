import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Prisma 7 no longer loads .env files on its own. Locally the Neon CLI writes
// .env.local (`neon env pull`); on CI/Vercel the variables are already set.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

// Migrations must use the direct (non-pooled) connection: Prisma Migrate breaks
// behind PgBouncer. `neon env pull` keeps DATABASE_URL_UNPOOLED current, so it
// wins over a hand-set DIRECT_URL (used on hosts without the Neon integration).
const directUrl = process.env.DATABASE_URL_UNPOOLED ?? process.env.DIRECT_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: { url: directUrl },
});
