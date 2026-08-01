import { NextResponse } from "next/server";
import { headers } from "next/headers";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { companyOnboardingInputSchema } from "@/lib/validation/company-onboarding";

export async function POST(request: Request) {
  try {
    const requestHeaders = await headers();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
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

    const companyId = crypto.randomUUID();
    // Verification is submitted only after required files are stored and
    // recorded through /api/company/documents.
    const status = "DRAFT";

    await prisma.$transaction([
      prisma.$executeRaw`
        INSERT INTO "Company" (
          "id", "businessTrack", "legalName", "displayName", "registrationNo", "tinNumber", "countryCode",
          "region", "city", "addressLine1", "addressLine2", "phone", "email", "website",
          "status", "isTrustBadge", "createdAt", "updatedAt"
        ) VALUES (
          ${companyId}, ${input.businessTrack}::"BusinessTrack", ${input.legalName}, ${input.displayName}, ${input.registrationNo || null},
          ${input.tinNumber || null}, ${input.countryCode}, ${input.region}, ${input.city},
          ${input.addressLine1}, ${input.addressLine2 || null}, ${input.phone}, ${input.email},
          ${input.website || null}, ${status}::"CompanyStatus", ${input.applyTrustBadge},
          NOW(), NOW()
        )
      `,
      prisma.$executeRaw`
        INSERT INTO "CompanyMember" (
          "companyId", "userId", "role", "status", "invitedByUserId", "invitedAt", "joinedAt", "createdAt", "updatedAt"
        ) VALUES (
          ${companyId}, ${session.user.id}, ${"OWNER"}::"CompanyMemberRole", ${"ACTIVE"}::"MembershipStatus",
          ${session.user.id}, NOW(), NOW(), NOW(), NOW()
        )
      `,
    ]);

    return NextResponse.json({ companyId }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create company onboarding profile." },
      { status: 500 }
    );
  }
}
