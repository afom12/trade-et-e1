import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { normalizePostgresSslMode } from "./database-url";

const globalForPrisma = global as unknown as {
  prisma?: PrismaClient;
  prismaSchemaVersion?: string;
};

// Bump this value when a schema change needs a fresh client during Next.js HMR.
// Production processes always start with a newly generated client.
const PRISMA_SCHEMA_VERSION = "2026-09-18-add-newsletter-subscribers";

const adapter = new PrismaPg({
  connectionString: normalizePostgresSslMode(process.env.DATABASE_URL),
});

const canReuseClient =
  Boolean(globalForPrisma.prisma) &&
  (process.env.NODE_ENV === "production" ||
    globalForPrisma.prismaSchemaVersion === PRISMA_SCHEMA_VERSION) &&
  ("newsletterSubscriber" in (globalForPrisma.prisma as unknown as Record<string, unknown>));

export const prisma = canReuseClient
  ? globalForPrisma.prisma!
  : new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaSchemaVersion = PRISMA_SCHEMA_VERSION;
}

export default prisma;
