import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function buildDatabaseUrl(rawUrl: string): string {
  // Append connection pool safety bounds for Hostinger Business hosting if not present
  try {
    const url = new URL(rawUrl);
    if (!url.searchParams.has("connectionLimit")) {
      url.searchParams.set("connectionLimit", process.env.DB_POOL_LIMIT || "10");
    }
    if (!url.searchParams.has("connectTimeout")) {
      url.searchParams.set("connectTimeout", "10000");
    }
    if (!url.searchParams.has("acquireTimeout")) {
      url.searchParams.set("acquireTimeout", "10000");
    }
    return url.toString();
  } catch {
    return rawUrl;
  }
}

function createPrismaClient(): PrismaClient {
  const databaseUrl = buildDatabaseUrl(
    process.env.DATABASE_URL || "mysql://root:@127.0.0.1:3306/ameer_perfumes"
  );
  const adapter = new PrismaMariaDb(databaseUrl);

  return new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === "development"
        ? ["error", "warn"]
        : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
