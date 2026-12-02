import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

type Tx = Prisma.TransactionClient;

/**
 * Execute work inside a transaction protected by a scoped PostgreSQL advisory transaction lock.
 * Scoping ensures high concurrency: mutations for company A do not block company B or catalog edits.
 */
export async function withScopedLock<T>(
  lockKey: string,
  work: (tx: Tx) => Promise<T>,
  options: { maxWait?: number; timeout?: number } = { maxWait: 10000, timeout: 20000 }
): Promise<T> {
  return prisma.$transaction(
    async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))`;
      return work(tx);
    },
    { maxWait: options.maxWait, timeout: options.timeout }
  );
}

/**
 * Company-scoped lock: serializes requests, approvals, replacements and cancellations
 * for a specific company without blocking other companies.
 */
export async function withCompanyLock<T>(
  companyId: string,
  work: (tx: Tx) => Promise<T>
): Promise<T> {
  return withScopedLock(`pkg:company:${companyId}`, work);
}

/**
 * Catalog-scoped lock: serializes package creation, updates, archiving and seeding.
 */
export async function withCatalogLock<T>(
  work: (tx: Tx) => Promise<T>
): Promise<T> {
  return withScopedLock("pkg:catalog", work);
}

/**
 * Payment-scoped lock: ensures payment references cannot race during concurrent approvals.
 */
export async function withPaymentReferenceLock<T>(
  paymentReference: string,
  work: (tx: Tx) => Promise<T>
): Promise<T> {
  return withScopedLock(`pkg:payment:${paymentReference.trim().toUpperCase()}`, work);
}
