import { NextResponse } from "next/server";
import { headers } from "next/headers";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { companyOnboardingInputSchema } from "@/lib/validation/company-onboarding";
import { Prisma } from "@/app/generated/prisma/client";
import { isTransientDatabaseError, retryOnce } from "@/lib/transient-database-error";

export async function POST(request: Request) {
  try {
    const requestHeaders = await headers();
    let session: Awaited<ReturnType<typeof auth.api.getSession>>;
    try {
      session = await retryOnce(() => auth.api.getSession({ headers: requestHeaders }));
    } catch (error: unknown) {
      console.error("Company onboarding session lookup failed:", error);
      return NextResponse.json(
        { error: "The database connection is temporarily unavailable. Please try again." },
        { status: 503 },
      );
    }

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = companyOnboardingInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid onboarding payload.",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;

    // Verification is submitted only after required files are stored and
    // recorded through /api/company/documents.
    const company = await prisma.company.create({
      data: {
        businessTrack: input.businessTrack,
        legalName: input.legalName,
        displayName: input.displayName,
        registrationNo: input.registrationNo ?? null,
        tinNumber: input.tinNumber ?? null,
        countryCode: input.countryCode,
        region: input.region,
        city: input.city,
        addressLine1: input.addressLine1,
        addressLine2: input.addressLine2 ?? null,
        phone: input.phone,
        email: input.email,
        website: input.website ?? null,
        status: "DRAFT",
        isTrustBadge: input.applyTrustBadge,
        members: {
          create: {
            userId: session.user.id,
            role: "OWNER",
            status: "ACTIVE",
            invitedByUserId: session.user.id,
            joinedAt: new Date(),
          },
        },
      },
      select: { id: true },
    });

    return NextResponse.json({ companyId: company.id }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const fields = Array.isArray(error.meta?.target) ? error.meta.target.map(String) : [];
      const label = fields.includes("tinNumber")
        ? "TIN number"
        : fields.includes("registrationNo")
          ? "registration number"
          : "company identifier";
      return NextResponse.json(
        { error: `A company with this ${label} already exists.` },
        { status: 409 },
      );
    }
    if (isTransientDatabaseError(error)) {
      return NextResponse.json(
        { error: "The database connection is temporarily unavailable. Please try again." },
        { status: 503 },
      );
    }
    console.error("Failed to create company onboarding profile:", error);
    return NextResponse.json(
      { error: "Failed to create company onboarding profile." },
      { status: 500 }
    );
  }
}
