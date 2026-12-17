import { Prisma, PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

/* --------- Prisma Configuration --------- */

const prismaClientSingleton = () => {
  const connectionString = process.env.DATABASE_URL;
  // No throw when unset: `next build` imports this without runtime env; `prisma db push` at startup fails loudly instead
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["query"] : ["error"],
  });
};

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? prismaClientSingleton();

// Reuse one client across dev hot reloads so connection pools don't pile up
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/** For update/delete with an ownership filter: "no matching row" (P2025) becomes null → 404. */
export const nullIfNotFound = (e: unknown): null => {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") return null;
  throw e;
};
