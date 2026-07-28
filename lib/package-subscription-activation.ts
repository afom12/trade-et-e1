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
  return prisma.$transaction(async (tx) => {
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
  }).catch((error) => {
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
