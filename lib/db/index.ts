import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { withVerifiedSsl } from "./url";

/**
 * App-wide Prisma client. Connects through Neon's **pooled** URL (DATABASE_URL);
 * migrations use the direct URL via prisma.config.ts.
 *
 * In development, Next.js hot reload re-evaluates modules, so the client is
 * cached on globalThis to avoid opening a new pool on every edit.
 */
function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set. Run `neon env pull` to populate .env.local.");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: withVerifiedSsl(connectionString) }) });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;

export * from "@/lib/generated/prisma/client";
