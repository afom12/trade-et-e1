import prisma from "@/lib/prisma";
import { getExchangeRate } from "@/lib/currency-formatting";

/**
 * Server-authoritative ETB-per-USD rate. Stored on the global
 * platform_commercial_policy row so every server instance prices USD packages
 * identically; the in-memory/env rate is only the fallback when no admin rate
 * has been saved (or the database cannot be read).
 */

const POLICY_ID = "global";
/** Short cache: a saved rate reaches every instance within this window. */
const CACHE_MS = 60_000;

let cached: { rate: number; expiresAt: number } | null = null;

export type StoredExchangeRate = {
  rate: number;
  source: "admin" | "environment";
  updatedAt: Date | null;
  updatedBy: string | null;
};

export async function readExchangeRate(): Promise<StoredExchangeRate> {
  try {
    const policy = await prisma.platformCommercialPolicy.findUnique({
      where: { id: POLICY_ID },
      select: { etbPerUsdRate: true, etbPerUsdRateUpdatedAt: true, etbPerUsdRateUpdatedBy: true },
    });
    const rate = policy?.etbPerUsdRate ? Number(policy.etbPerUsdRate) : NaN;
    if (Number.isFinite(rate) && rate > 0) {
      return {
        rate,
        source: "admin",
        updatedAt: policy?.etbPerUsdRateUpdatedAt ?? null,
        updatedBy: policy?.etbPerUsdRateUpdatedBy ?? null,
      };
    }
  } catch (error) {
    console.error("[exchange-rate] stored rate could not be read; using environment rate:", error);
  }
  return { rate: getExchangeRate(), source: "environment", updatedAt: null, updatedBy: null };
}

/** ETB per 1 USD for server-side pricing (checkout, invoices, conversions). */
export async function getServerExchangeRate(now = Date.now()): Promise<number> {
  if (cached && cached.expiresAt > now) return cached.rate;
  const { rate } = await readExchangeRate();
  cached = { rate, expiresAt: now + CACHE_MS };
  return rate;
}

export async function saveExchangeRate(rate: number, adminUserId: string): Promise<StoredExchangeRate> {
  if (!Number.isFinite(rate) || rate <= 0 || rate > 100_000) {
    throw new RangeError("Exchange rate must be a positive number.");
  }
  const value = rate.toFixed(6);
  const now = new Date();
  await prisma.platformCommercialPolicy.upsert({
    where: { id: POLICY_ID },
    create: { id: POLICY_ID, etbPerUsdRate: value, etbPerUsdRateUpdatedAt: now, etbPerUsdRateUpdatedBy: adminUserId },
    update: { etbPerUsdRate: value, etbPerUsdRateUpdatedAt: now, etbPerUsdRateUpdatedBy: adminUserId },
  });
  cached = null;
  return { rate: Number(value), source: "admin", updatedAt: now, updatedBy: adminUserId };
}

/** Test hook. */
export function clearExchangeRateCache() {
  cached = null;
}
