import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { createAdminNotifications } from "@/features/notifications/server/notify";
import { packageRequestNotification } from "@/lib/new-pkgcontroller/request-notifications";
import { HttpError, fail } from "@/lib/new-pkgcontroller/errors";
import { assertCountryAllowsPurchase } from "@/lib/new-pkgcontroller/country-policy";
import { isValidSellerPackageUpgrade } from "@/lib/seller-package-upgrade";

/**
 * Creates a PENDING legacy seller-package subscription awaiting admin payment
 * confirmation, and alerts admins in the same transaction. The caller has
 * already confirmed the user manages the company.
 */
export async function createLegacyPackageRequest(input: {
  userId: string;
  companyId: string;
  packageId: string;
  /** Marks the admin alert as a bank-transfer (proforma) request. */
  bankTransfer?: boolean;
}) {
  const company = await prisma.company.findUnique({ where: { id: input.companyId } });
  if (!company) fail(404, "Company not found.");

  const targetPackage = await prisma.servicePackage.findFirst({
    where: { id: input.packageId, isActive: true, audience: "SELLER" },
  });
  if (!targetPackage) return fail(404, "Selected package is not available.");
  assertCountryAllowsPurchase(company!.countryCode, {
    marketplaces: targetPackage.track === "LOCAL_B2B" ? ["LOCAL_B2B"] : [],
    // A free package request is not a bank transfer.
    gateway: Number(targetPackage.price) > 0 ? "MANUAL" : undefined,
  });

  try {
    return await prisma.$transaction(
      async (tx) => {
        // Serialize requests for this company so two browser retries cannot
        // both pass the existence check and create duplicate pending rows.
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${"seller-package:" + input.companyId}, 0))`;

        // Check for existing pending or active subscription FOR THIS SPECIFIC TRACK
        const pending = await tx.userSubscription.findFirst({
          where: { companyId: input.companyId, package: { track: targetPackage.track }, status: "PENDING" },
        });
        if (pending) fail(409, "A package request for this company is already pending admin approval.");

        const active = await tx.userSubscription.findFirst({
          where: {
            companyId: input.companyId,
            package: { track: targetPackage.track },
            status: "ACTIVE",
            endDate: { gte: new Date() },
          },
          include: { package: true },
          orderBy: { createdAt: "desc" },
        });
        if (active && !isValidSellerPackageUpgrade(active.package, targetPackage)) {
          fail(409, "Choose a higher seller package that preserves your current features and allowances.");
        }

        // endDate/requestsRemaining are placeholders until admin approval sets
        // the real activation window; PENDING subscriptions grant no access.
        const subscription = await tx.userSubscription.create({
          data: {
            userId: input.userId,
            companyId: input.companyId,
            packageId: targetPackage.id,
            status: "PENDING",
            endDate: new Date(Date.now() + targetPackage.durationDays * 24 * 60 * 60 * 1000),
            requestsRemaining: targetPackage.maxRequests,
          },
          include: { package: true },
        });
        await createAdminNotifications(tx, [packageRequestNotification({
          id: subscription.id,
          planName: targetPackage.name,
          requestedBy: company!.displayName,
          createdAt: subscription.createdAt,
          source: "legacy",
          bankTransfer: input.bankTransfer,
        })]);
        return subscription;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      fail(409, "Another package request is being processed. Please try again.");
    }
    throw error;
  }
}
