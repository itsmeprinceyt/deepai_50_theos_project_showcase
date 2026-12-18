// Single shared PrismaClient instance (stored on globalThis so Next.js dev hot-reloads
// don't open a new SQLite connection on every change).
//
// The adapter is our port of Prisma's better-sqlite3 adapter — see src/lib/db-adapter.ts.

import "server-only";
import { PrismaClient } from "@/generated/prisma/client";
import { AppSqliteAdapterFactory } from "@/lib/db-adapter";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const adapter = new AppSqliteAdapterFactory({
    url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
  });
  return new PrismaClient({ adapter });
}

export const prisma: PrismaClient = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
