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

export type BuyerSupplierQuota = {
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
};

function emptyQuota(track: PackageTrack, pendingPackageId: string | null): BuyerSupplierQuota {
  return {
    track,
    hasActiveSubscription: false,
    isPending: Boolean(pendingPackageId),
    pendingPackageId,
    selfServeUnlock: false,
    packageName: null,
    used: 0,
    max: 0,
    remaining: 0,
    isUnlimited: false,
  };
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

  const [subscription, pending, used] = await Promise.all([
    prisma.userSubscription.findFirst({
      where: {
        userId,
        companyId: null,
        status: "ACTIVE",
        endDate: { gte: new Date() },
        package: {
          audience: "BUYER",
          track,
          buyerCanUnlockSupplierContacts: true,
          isActive: true,
        },
      },
      include: { package: true },
      orderBy: { endDate: "desc" },
    }),
    prisma.userSubscription.findFirst({
      where: {
        userId,
        companyId: null,
        status: "PENDING",
        package: { audience: "BUYER", track, isActive: true },
      },
      select: { packageId: true },
    }),
    prisma.supplierAccessGrant.count({
      where: { userId, company: { businessTrack } },
    }),
  ]);

  if (!subscription) {
    const quota = emptyQuota(track, pending?.packageId ?? null);
    // Admin-issued grants can exist without a live package; still report them
    // so the dashboard never shows fewer suppliers than the buyer can see.
    quota.used = used;
    return quota;
  }

  const max = subscription.package.maxRequests;
  const isUnlimited = max >= UNLIMITED_SUPPLIER_UNLOCKS;

  return {
    track,
    hasActiveSubscription: true,
    isPending: false,
    pendingPackageId: null,
    selfServeUnlock: subscription.package.buyerSelfServeUnlock,
    packageName: subscription.package.name,
    used,
    max,
    remaining: isUnlimited ? max : Math.max(0, max - used),
    isUnlimited,
  };
}

export type UnlockFailureCode =
  | "COMPANY_NOT_FOUND"
  | "TRACK_UNSUPPORTED"
  | "NO_PACKAGE"
  | "DESK_CURATED"
  | "QUOTA_EXHAUSTED"
  | "CONFLICT";

export type UnlockSupplierResult =
  | {
      ok: true;
      alreadyUnlocked: boolean;
      grantId: string;
      quota: BuyerSupplierQuota;
    }
  | {
      ok: false;
      code: UnlockFailureCode;
      message: string;
      quota: BuyerSupplierQuota | null;
    };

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
  if (!quota.hasActiveSubscription) {
    return {
      ok: false,
      code: "NO_PACKAGE",
      message: quota.isPending
        ? "Your sourcing package is still awaiting approval. We'll email you as soon as it's active."
        : "A sourcing package is required to unlock supplier contact details.",
      quota,
    };
  }
  if (!quota.selfServeUnlock) {
    return {
      ok: false,
      code: "DESK_CURATED",
      message: `${quota.packageName} unlocks are handled by our sourcing desk. Contact us and we'll unlock this supplier for you.`,
      quota,
    };
  }
  if (!quota.isUnlimited && quota.remaining <= 0) {
    return {
      ok: false,
      code: "QUOTA_EXHAUSTED",
      message: `You've unlocked all ${quota.max} suppliers included in ${quota.packageName}. Upgrade to unlock more.`,
      quota,
    };
  }

  const businessTrack = company.businessTrack;

  try {
    const grantId = await prisma.$transaction(
      async (tx) => {
        const grant = await tx.supplierAccessGrant.create({
          data: { userId, companyId },
          select: { id: true },
        });

        if (!quota.isUnlimited) {
          const usedAfter = await tx.supplierAccessGrant.count({
            where: { userId, company: { businessTrack } },
          });
          if (usedAfter > quota.max) {
            throw new QuotaExceededError();
          }
        }

        return grant.id;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    return {
      ok: true,
      alreadyUnlocked: false,
      grantId,
      quota: await getBuyerSupplierQuota(userId, track),
    };
  } catch (error) {
    if (error instanceof QuotaExceededError) {
      return {
        ok: false,
        code: "QUOTA_EXHAUSTED",
        message: `You've unlocked all ${quota.max} suppliers included in ${quota.packageName}. Upgrade to unlock more.`,
        quota: await getBuyerSupplierQuota(userId, track),
      };
    }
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

class QuotaExceededError extends Error {
  constructor() {
    super("Supplier unlock quota exceeded.");
    this.name = "QuotaExceededError";
  }
}
