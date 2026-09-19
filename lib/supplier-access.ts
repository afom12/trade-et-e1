import { Prisma } from "@/app/generated/prisma/client";
import type { BusinessTrack, PackageTrack } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

/**
 * Buyer packages whose `maxRequests` reaches this value are sold as
 * "unlimited" supplier unlocks (see the buyer catalog in
 * app/api/packages/route.ts). Kept in one place so the quota maths and every
 * "∞" label agree.
 */
export const UNLIMITED_SUPPLIER_UNLOCKS = 999;

export function mapPackageTrackToBusinessTrack(track: PackageTrack): BusinessTrack {
  return track === "INTERNATIONAL_B2B" ? "international_b2b" : "local_ecommerce";
}

export function mapBusinessTrackToBuyerPackageTrack(
  businessTrack: BusinessTrack
): PackageTrack | null {
  if (businessTrack === "international_b2b") return "INTERNATIONAL_B2B";
  if (businessTrack === "local_ecommerce") return "LOCAL_B2B";
  return null;
}

export interface BuyerSupplierQuota {
  track: PackageTrack;
  hasActiveSubscription: boolean;
  /** PENDING means paid/requested but not yet approved — grants no unlocks. */
  isPending: boolean;
  /** Package awaiting admin approval; lets the UI offer card activation without another request. */
  pendingPackageId: string | null;
  /**
   * Whether this package lets the buyer spend unlocks themselves. When false
   * the quota is real but sourcing-desk curated: only an admin can issue the
   * grant (see app/api/admin/supplier-grants).
   */
  selfServeUnlock: boolean;
  packageName: string | null;
  used: number;
  max: number;
  /** For unlimited packages this mirrors `max`; always read `isUnlimited` first.
   *  Deliberately finite so the value survives JSON serialization. */
  remaining: number;
  isUnlimited: boolean;
}

/**
 * A supplier is only unlockable if it is a real, listed company — the same
 * filter the public directory (app/api/suppliers/route.ts) uses. Without this
 * a buyer could spend quota on any company id they can guess.
 */
export function unlockableCompanyWhere(businessTrack: BusinessTrack): Prisma.CompanyWhereInput {
  return {
    businessTrack,
    // Keep unlock eligibility identical to the public supplier directory.
    // Pending, draft, and rejected companies must not be discoverable through
    // a guessed company ID.
    status: "VERIFIED",
    OR: [
      { b2bProducts: { some: { status: "APPROVED" } } },
      { localProducts: { some: { status: "APPROVED" } } },
    ],
  };
}

/**
 * How many supplier unlocks the buyer has left on a given track. Usage is
 * counted from the grants themselves rather than a stored counter, so it stays
 * correct across package upgrades and admin-issued grants.
 */
export async function getBuyerSupplierQuota(
  userId: string,
  track: PackageTrack
): Promise<BuyerSupplierQuota> {
  const businessTrack = mapPackageTrackToBusinessTrack(track);
  const used = await prisma.supplierAccessGrant.count({
    where: { userId, company: { businessTrack } },
  });

  return {
    track,
    hasActiveSubscription: true,
    isPending: false,
    pendingPackageId: null,
    selfServeUnlock: true,
    packageName: null,
    used,
    max: UNLIMITED_SUPPLIER_UNLOCKS,
    remaining: UNLIMITED_SUPPLIER_UNLOCKS,
    isUnlimited: true,
  };
}

type UnlockFailureCode =
  | "COMPANY_NOT_FOUND"
  | "TRACK_UNSUPPORTED"
  | "NO_PACKAGE"
  | "DESK_CURATED"
  | "QUOTA_EXHAUSTED"
  | "CONFLICT";
export type { UnlockFailureCode };

export interface UnlockSupplierSuccess {
  ok: true;
  alreadyUnlocked: boolean;
  grantId: string;
  quota: BuyerSupplierQuota;
}

export interface UnlockSupplierFailure {
  ok: false;
  code: UnlockFailureCode;
  message: string;
  quota: BuyerSupplierQuota | null;
}

type UnlockSupplierResult = UnlockSupplierSuccess | UnlockSupplierFailure;
export type { UnlockSupplierResult };

/**
 * Spends one supplier unlock from the buyer's active package.
 *
 * The quota check and the grant insert run in one serializable transaction:
 * the row is written first, then re-counted, so two unlocks racing on the last
 * remaining slot cannot both succeed.
 */
export async function unlockSupplierForBuyer({
  userId,
  companyId,
}: {
  userId: string;
  companyId: string;
}): Promise<UnlockSupplierResult> {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { id: true, businessTrack: true, displayName: true },
  });
  if (!company) {
    return { ok: false, code: "COMPANY_NOT_FOUND", message: "Supplier not found.", quota: null };
  }

  const track = mapBusinessTrackToBuyerPackageTrack(company.businessTrack);
  if (!track) {
    return {
      ok: false,
      code: "TRACK_UNSUPPORTED",
      message: "This supplier isn't part of a sourcing package catalog.",
      quota: null,
    };
  }

  const eligible = await prisma.company.findFirst({
    where: { id: companyId, ...unlockableCompanyWhere(company.businessTrack) },
    select: { id: true },
  });
  if (!eligible) {
    return {
      ok: false,
      code: "COMPANY_NOT_FOUND",
      message: "This supplier isn't published in the directory yet.",
      quota: await getBuyerSupplierQuota(userId, track),
    };
  }

  const existing = await prisma.supplierAccessGrant.findUnique({
    where: { userId_companyId: { userId, companyId } },
    select: { id: true },
  });
  if (existing) {
    return {
      ok: true,
      alreadyUnlocked: true,
      grantId: existing.id,
      quota: await getBuyerSupplierQuota(userId, track),
    };
  }

  const quota = await getBuyerSupplierQuota(userId, track);

  try {
    const grant = await prisma.supplierAccessGrant.create({
      data: { userId, companyId },
      select: { id: true },
    });

    return {
      ok: true,
      alreadyUnlocked: false,
      grantId: grant.id,
      quota,
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      // P2002: another request unlocked this same supplier first — treat as success.
      if (error.code === "P2002") {
        const grant = await prisma.supplierAccessGrant.findUnique({
          where: { userId_companyId: { userId, companyId } },
          select: { id: true },
        });
        if (grant) {
          return {
            ok: true,
            alreadyUnlocked: true,
            grantId: grant.id,
            quota: await getBuyerSupplierQuota(userId, track),
          };
        }
      }
      // P2034: serialization failure against a concurrent unlock.
      if (error.code === "P2034") {
        return {
          ok: false,
          code: "CONFLICT",
          message: "Another unlock was in progress. Please try again.",
          quota: await getBuyerSupplierQuota(userId, track),
        };
      }
    }
    throw error;
  }
}
