import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { normalizePostgresSslMode } from "./database-url";

const globalForPrisma = global as unknown as {
  prisma?: PrismaClient;
  prismaSchemaVersion?: string;
};

// Bump this value when a schema change needs a fresh client during Next.js HMR.
// Production processes always start with a newly generated client.
const PRISMA_SCHEMA_VERSION = "2026-11-23-africa-trade-p0-trust";

const adapter = new PrismaPg({
  connectionString: normalizePostgresSslMode(process.env.DATABASE_URL),
  // The database is remote (~200 ms per round trip), and opening a TLS
  // connection costs several seconds. pg's default 10 s idle timeout dropped
  // pooled connections between requests, so keep them warm much longer.
  idleTimeoutMillis: 5 * 60_000,
  keepAlive: true,
});

const canReuseClient =
  Boolean(globalForPrisma.prisma) &&
  (process.env.NODE_ENV === "production" ||
    globalForPrisma.prismaSchemaVersion === PRISMA_SCHEMA_VERSION) &&
  Boolean((globalForPrisma.prisma as unknown as Record<string, unknown>)?.newPkgPlan) &&
  Boolean((globalForPrisma.prisma as unknown as Record<string, unknown>)?.newPkgSubscription) &&
  Boolean((globalForPrisma.prisma as unknown as Record<string, unknown>)?.newPkgEvent) &&
  Boolean((globalForPrisma.prisma as unknown as Record<string, unknown>)?.newPkgMarketplace) &&
  Boolean((globalForPrisma.prisma as unknown as Record<string, unknown>)?.sellerPostUsage) &&
  Boolean((globalForPrisma.prisma as unknown as Record<string, unknown>)?.chapaPaymentIntent) &&
  Boolean((globalForPrisma.prisma as unknown as Record<string, unknown>)?.aviationSubmission) &&
  Boolean((globalForPrisma.prisma as unknown as Record<string, unknown>)?.newPkgReminderDelivery) &&
  Boolean((globalForPrisma.prisma as unknown as Record<string, unknown>)?.towerInvestorEnquiry) &&
  Boolean((globalForPrisma.prisma as unknown as Record<string, unknown>)?.sellerTrialSetting);

export const prisma = canReuseClient
  ? globalForPrisma.prisma!
  : new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaSchemaVersion = PRISMA_SCHEMA_VERSION;
}

export default prisma;
