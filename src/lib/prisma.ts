import { PrismaClient } from "@prisma/client";

// Reuse a single PrismaClient across hot reloads in dev to avoid exhausting connections.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// Supabase's PgBouncer transaction pooler (port 6543) supports multiplexed connections.
// A pool size of 1 causes queue timeouts on warm serverless instances when autosave and
// presence heartbeats overlap; bump connection_limit=1 -> 5 while keeping pgbouncer=true.
function getRuntimeUrl(): string | undefined {
  const url = process.env.DATABASE_URL;
  if (!url) return undefined;
  return url.replace(/connection_limit=1\b/, "connection_limit=5");
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: getRuntimeUrl() ? { db: { url: getRuntimeUrl() } } : undefined,
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
