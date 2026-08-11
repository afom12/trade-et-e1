import { NextResponse } from "next/server";
import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { requireCompanyManager } from "@/lib/company-membership";
import { packageRequestSchema } from "@/lib/validation/package-request";
import { notifyAdmins } from "@/lib/notifications";
import { isValidSellerPackageUpgrade } from "@/lib/seller-package-upgrade";

export async function POST(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const body = await request.json().catch(() => null);
  const parsed = packageRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }
  const { companyId, packageId } = parsed.data;

  const membership = await requireCompanyManager(session.user.id, companyId);
  if (!membership) {
    return NextResponse.json(
      { error: "Only a company owner or admin can request a package." },
      { status: 403 }
    );
  }

  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) {
    return NextResponse.json({ error: "Company not found." }, { status: 404 });
  }

  const targetPackage = await prisma.servicePackage.findFirst({
    where: { id: packageId, isActive: true, audience: "SELLER" },
  });
  if (!targetPackage) {
    return NextResponse.json({ error: "Selected package is not available." }, { status: 404 });
  }

  let subscription;
  try {
    subscription = await prisma.$transaction(
      async (tx) => {
        // Serialize requests for this company so two browser retries cannot
        // both pass the existence check and create duplicate pending rows.
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${"seller-package:" + companyId}, 0))`;

        // Check for existing pending or active subscription FOR THIS SPECIFIC TRACK
        const pending = await tx.userSubscription.findFirst({
          where: {
            companyId,
            package: { track: targetPackage.track },
            status: "PENDING",
          },
        });
        if (pending) throw new ExistingPackageRequestError("PENDING");

        const active = await tx.userSubscription.findFirst({
          where: {
            companyId,
            package: { track: targetPackage.track },
            status: "ACTIVE",
            endDate: { gte: new Date() },
          },
          include: { package: true },
          orderBy: { createdAt: "desc" },
        });
        if (active && !isValidSellerPackageUpgrade(active.package, targetPackage)) {
          throw new ExistingPackageRequestError("ACTIVE");
        }

        // endDate/requestsRemaining are placeholders until admin approval sets
        // the real activation window; PENDING subscriptions grant no access.
        return tx.userSubscription.create({
          data: {
            userId: session.user.id,
            companyId,
            packageId: targetPackage.id,
            status: "PENDING",
            endDate: new Date(Date.now() + targetPackage.durationDays * 24 * 60 * 60 * 1000),
            requestsRemaining: targetPackage.maxRequests,
          },
          include: { package: true },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  } catch (error) {
    if (error instanceof ExistingPackageRequestError) {
      return NextResponse.json(
        {
          error:
            error.status === "PENDING"
              ? "A package request for this company is already pending admin approval."
              : "Choose a higher seller package that preserves your current features and allowances.",
        },
        { status: 409 }
      );
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      return NextResponse.json(
        { error: "Another package request is being processed. Please try again." },
        { status: 409 }
      );
    }
    throw error;
  }

  notifyAdmins({
    type: "PACKAGE_REQUEST_PENDING",
    title: `New package request: ${company.displayName}`,
    body: `${targetPackage.name} — awaiting approval`,
    link: "/dashboard/packages",
  });

  return NextResponse.json({
    success: true,
    message: `Package request submitted for ${targetPackage.name}. Our sales team will review and contact you.`,
    subscription,
  });
}

class ExistingPackageRequestError extends Error {
  constructor(readonly status: string) {
    super("A current package request already exists.");
  }
}
