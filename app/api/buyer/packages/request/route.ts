import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { packageRequestSchema } from "@/lib/validation/package-request";

export async function POST(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const body = await request.json().catch(() => null);
  // Buyer packages aren't tied to a company; ignore any companyId the client sends.
  const parsed = packageRequestSchema.pick({ packageId: true }).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }
  const { packageId } = parsed.data;

  const targetPackage = await prisma.servicePackage.findFirst({
    where: { id: packageId, isActive: true, audience: "BUYER" },
  });
  if (!targetPackage) {
    return NextResponse.json({ error: "Selected package is not available." }, { status: 404 });
  }

  const existing = await prisma.userSubscription.findFirst({
    where: {
      userId: session.user.id,
      status: { in: ["ACTIVE", "PENDING"] },
      package: { audience: "BUYER", track: targetPackage.track },
    },
  });
  if (existing) {
    return NextResponse.json(
      {
        error:
          existing.status === "PENDING"
            ? "You already have a package request pending admin approval for this service."
            : "You already have an active package for this service.",
      },
      { status: 409 }
    );
  }

  const subscription = await prisma.userSubscription.create({
    data: {
      userId: session.user.id,
      packageId: targetPackage.id,
      status: "PENDING",
      endDate: new Date(Date.now() + targetPackage.durationDays * 24 * 60 * 60 * 1000),
      requestsRemaining: targetPackage.maxRequests,
    },
    include: { package: true },
  });

  return NextResponse.json({
    success: true,
    message: `Package request submitted for ${targetPackage.name}. Our sales team will review and contact you.`,
    subscription,
  });
}
