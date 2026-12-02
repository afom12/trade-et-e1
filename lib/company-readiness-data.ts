import prisma from "@/lib/prisma";
import { getCompanyReadiness, type CompanyReadiness } from "@/lib/company-readiness";

/** Company columns `getCompanyReadiness` reads. Spread into a Prisma `select`. */
export const READINESS_COMPANY_SELECT = {
  status: true,
  tagline: true,
  description: true,
  logoUrl: true,
  bannerUrl: true,
  aboutImageUrl: true,
  yearEstablished: true,
  employeeCount: true,
  operatingHours: true,
  whyBuyReasons: true,
  exportMarkets: true,
  exportCapabilities: true,
  shippingTerms: true,
  paymentTerms: true,
  certifications: true,
  phone: true,
  email: true,
  city: true,
  addressLine1: true,
} as const;

export type ReadinessCounts = { approvedProducts: number; activeOwners: number };

/** Approved listings and active owners per company, in three grouped queries. */
export async function loadReadinessCounts(companyIds: string[]): Promise<Map<string, ReadinessCounts>> {
  const counts = new Map<string, ReadinessCounts>(
    companyIds.map((id) => [id, { approvedProducts: 0, activeOwners: 0 }]),
  );
  if (companyIds.length === 0) return counts;

  const [b2b, local, owners] = await Promise.all([
    prisma.b2bProduct.groupBy({
      by: ["companyId"],
      where: { companyId: { in: companyIds }, status: "APPROVED" },
      _count: { _all: true },
    }),
    prisma.localProduct.groupBy({
      by: ["companyId"],
      where: { companyId: { in: companyIds }, status: "APPROVED" },
      _count: { _all: true },
    }),
    prisma.companyMember.groupBy({
      by: ["companyId"],
      where: { companyId: { in: companyIds }, role: "OWNER", status: "ACTIVE" },
      _count: { _all: true },
    }),
  ]);

  for (const row of [...b2b, ...local]) {
    const entry = row.companyId ? counts.get(row.companyId) : undefined;
    if (entry) entry.approvedProducts += row._count._all;
  }
  for (const row of owners) {
    const entry = counts.get(row.companyId);
    if (entry) entry.activeOwners += row._count._all;
  }
  return counts;
}

/**
 * Verified companies for public supplier lists, complete profiles first
 * (lib/company-readiness.ts), then featured, then newest. Incomplete verified
 * profiles are still listed (decision 2026-11-16) so a list is never empty
 * while admins finish them. Locked sellers are never VERIFIED, so excluded.
 */
export async function listVerifiedCompaniesCompleteFirst(limit: number) {
  const companies = await prisma.company.findMany({
    where: { status: "VERIFIED" },
    select: {
      ...READINESS_COMPANY_SELECT,
      id: true,
      displayName: true,
      legalName: true,
      businessTrack: true,
      region: true,
      countryCode: true,
      isTrustBadge: true,
      createdAt: true,
    },
    orderBy: [{ isTrustBadge: "desc" }, { createdAt: "desc" }],
    // Enough candidates for complete profiles to rise to the top.
    take: Math.max(limit * 4, 48),
  });
  const readiness = await readinessFor(companies);
  return companies
    .map((company) => ({ company, publicReady: readiness.get(company.id)?.publicReady ?? false }))
    // Stable: within each group the featured-then-newest order is kept.
    .sort((a, b) => Number(b.publicReady) - Number(a.publicReady))
    .slice(0, limit)
    .map(({ company, publicReady }) => ({
      id: company.id,
      displayName: company.displayName,
      legalName: company.legalName,
      businessTrack: company.businessTrack,
      city: company.city,
      region: company.region,
      countryCode: company.countryCode,
      status: company.status,
      isTrustBadge: company.isTrustBadge,
      logoUrl: company.logoUrl,
      tagline: company.tagline,
      createdAt: company.createdAt,
      publicReady,
    }));
}

type ReadinessCompanyRow = { id: string } & {
  [K in keyof typeof READINESS_COMPANY_SELECT]: K extends "yearEstablished" ? number | null : K extends "status" ? string : string | null;
};

/** Readiness for each company row (selected with READINESS_COMPANY_SELECT). */
export async function readinessFor<T extends ReadinessCompanyRow>(rows: T[]): Promise<Map<string, CompanyReadiness>> {
  const counts = await loadReadinessCounts(rows.map((row) => row.id));
  return new Map(
    rows.map((row) => [
      row.id,
      getCompanyReadiness({ ...row, ...(counts.get(row.id) ?? { approvedProducts: 0, activeOwners: 0 }) }),
    ]),
  );
}
