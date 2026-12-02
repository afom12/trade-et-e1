import { HttpError } from "@/lib/new-pkgcontroller/errors";
import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

export async function activatePaidPackageSubscription({
  userId,
  companyId,
  packageId,
  paymentReference,
}: {
  userId: string;
  companyId?: string | null;
  packageId: string;
  paymentReference: string;
}) {
  return prisma.$transaction((tx) =>
    activatePaidPackageSubscriptionWithTransaction(tx, {
      userId,
      companyId,
      packageId,
      paymentReference,
    }),
  ).catch((error) => {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return prisma.userSubscription.findFirstOrThrow({
        where: { paymentReference },
      });
    }
    throw error;
  });
}

export async function activatePaidPackageSubscriptionWithTransaction(
  tx: Prisma.TransactionClient,
  {
    userId,
    companyId,
    packageId,
    paymentReference,
  }: {
    userId: string;
    companyId?: string | null;
    packageId: string;
    paymentReference: string;
  },
) {
  const targetPackage = await tx.servicePackage.findUnique({
      where: { id: packageId },
    });
    if (!targetPackage || !targetPackage.isActive) {
      throw new Error("Selected package is not available.");
    }

    const now = new Date();
    const endDate = new Date(
      now.getTime() + targetPackage.durationDays * 24 * 60 * 60 * 1000
    );

    const existingPaid = await tx.userSubscription.findFirst({
      where: { paymentReference },
    });
    if (existingPaid) return existingPaid;

    // Never pay twice: the same package still active with allowance left means
    // this payment duplicates it (the purchase pages refuse it too). Refused
    // here so the payment is reviewed and refunded instead of replacing it.
    if (companyId) {
      const duplicate = await tx.userSubscription.findFirst({
        where: {
          companyId,
          packageId,
          status: "ACTIVE",
          endDate: { gt: now },
          requestsRemaining: { gt: 0 },
          paymentReference: { not: paymentReference },
        },
        select: { id: true },
      });
      if (duplicate) {
        throw new HttpError(
          409,
          `Possible duplicate payment for ${targetPackage.name}: this company already has it active. The payment must be reviewed and refunded if it was not intended.`,
        );
      }
    }

    if (companyId) {
      await tx.userSubscription.updateMany({
        where: {
          companyId,
          status: "ACTIVE",
          package: { track: targetPackage.track },
        },
        data: { status: "EXPIRED" },
      });
    } else {
      await tx.userSubscription.updateMany({
        where: {
          userId,
          companyId: null,
          status: "ACTIVE",
          package: { audience: "BUYER", track: targetPackage.track },
        },
        data: { status: "EXPIRED" },
      });
    }

    const pending = await tx.userSubscription.findFirst({
      where: {
        userId,
        companyId: companyId ?? null,
        packageId,
        status: "PENDING",
      },
      orderBy: { createdAt: "desc" },
    });

    const data = {
      status: "ACTIVE" as const,
      startDate: now,
      endDate,
      requestsRemaining: targetPackage.maxRequests,
      paymentReference,
    };

    if (pending) {
      return tx.userSubscription.update({
        where: { id: pending.id },
        data,
      });
    }

    return tx.userSubscription.create({
      data: {
        userId,
        companyId: companyId ?? null,
        packageId,
        ...data,
      },
    });
}
