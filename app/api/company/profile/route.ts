import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-data";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { z } from "zod";
import { isAdminUser } from "@/lib/require-admin";
import { countryChangeRefusal } from "@/lib/company-country-change";
import { withCompanyLock } from "@/lib/new-pkgcontroller/locking";

const optionalText = z.string().max(5000).optional();

/**
 * Every field a company controls on its own storefront. Anything a buyer sees
 * on /company/[id] that is not derived from real activity must be settable
 * here, otherwise the profile would be showing content the company can't own.
 */
const updateCompanyProfileSchema = z.object({
  companyId: z.string().min(1),

  // Identity — locked once verification is APPROVED (enforced below).
  legalName: z.string().min(2).max(200).optional(),
  registrationNo: z.string().max(100).optional(),
  tinNumber: z.string().max(100).optional(),

  // Brand
  displayName: z.string().min(2).max(200).optional(),
  tagline: optionalText,
  description: optionalText,
  logoUrl: optionalText,
  bannerUrl: optionalText,
  aboutImageUrl: optionalText,

  // Contact
  phone: z.string().max(50).optional(),
  email: z.string().email().optional().or(z.literal("")),
  website: optionalText,

  // Address. The business country also decides marketplaces and payment
  // methods, so changing it has its own rules (lib/company-country-change.ts).
  countryCode: z.string().trim().length(2).transform((value) => value.toUpperCase()).optional(),
  city: z.string().max(120).optional(),
  region: z.string().max(120).optional(),
  addressLine1: z.string().max(300).optional(),
  addressLine2: z.string().max(300).optional(),

  // Operations
  yearEstablished: z.number().int().min(1800).max(new Date().getFullYear()).optional(),
  employeeCount: z.string().max(120).optional(),
  facilitiesCount: z.number().int().min(0).max(10_000).optional(),
  operatingHours: z.string().max(300).optional(),
  onTimeDeliveryRate: z.number().int().min(0).max(100).optional(),

  // Storefront content blocks
  exportMarkets: optionalText,
  exportCapabilities: optionalText,
  companyUpdates: optionalText,
  certifications: optionalText,
  whyBuyReasons: optionalText,
  shippingTerms: optionalText,
  packagingDetails: optionalText,
  oemCapability: optionalText,
  paymentTerms: optionalText,
});

/** Fields an approved company can no longer change without re-verification. */
const IDENTITY_FIELDS = ["legalName", "registrationNo", "tinNumber"] as const;

/** Blank input clears these columns instead of storing an empty string. */
const NULLABLE_WHEN_BLANK = new Set([
  "tagline",
  "description",
  "logoUrl",
  "bannerUrl",
  "aboutImageUrl",
  "email",
  "website",
  "registrationNo",
  "tinNumber",
  "employeeCount",
  "operatingHours",
  "exportMarkets",
  "exportCapabilities",
  "companyUpdates",
  "certifications",
  "whyBuyReasons",
  "shippingTerms",
  "packagingDetails",
  "oemCapability",
  "paymentTerms",
]);

export async function GET(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const { searchParams } = new URL(request.url);
  const companyId = searchParams.get("companyId");

  try {
    const membership = await prisma.companyMember.findFirst({
      where: {
        userId: session.user.id,
        status: "ACTIVE",
        ...(companyId ? { companyId } : {}),
      },
      include: {
        company: {
          include: {
            verification: true,
            documents: true,
          },
        },
      },
    });

    if (!membership?.company) {
      return NextResponse.json({ error: "Company profile not found or access denied." }, { status: 404 });
    }

    return NextResponse.json({ success: true, company: membership.company, role: membership.role });
  } catch (error: any) {
    console.error("Error loading manager company profile:", error);
    return NextResponse.json({ error: "Failed to load company profile." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  try {
    const body = await request.json().catch(() => null);
    const parsed = updateCompanyProfileSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue?.path?.join(".");
      return NextResponse.json(
        { error: field ? `${field}: ${issue.message}` : issue?.message ?? "Invalid profile data." },
        { status: 400 }
      );
    }

    const { companyId, ...fields } = parsed.data;
    const adminAccess = isAdminUser(session.user);

    const membership = adminAccess ? null : await prisma.companyMember.findFirst({
      where: {
        userId: session.user.id,
        companyId,
        status: "ACTIVE",
        role: { in: ["OWNER", "ADMIN", "STAFF", "FINANCE"] },
      },
    });

    if (!adminAccess && !membership) {
      return NextResponse.json(
        { error: "Forbidden. Only company owners and managers can update profile details." },
        { status: 403 }
      );
    }

    const existing = await prisma.company.findUnique({
      where: { id: companyId },
      select: {
        legalName: true,
        registrationNo: true,
        tinNumber: true,
        countryCode: true,
        verification: { select: { status: true } },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Company not found." }, { status: 404 });
    }

    // Verified identity is what buyers trust the badge for. Once an admin has
    // approved it, reject silent edits rather than dropping them unnoticed.
    if (!adminAccess && existing.verification?.status === "APPROVED") {
      const attempted = IDENTITY_FIELDS.filter((key) => {
        const next = fields[key];
        return next !== undefined && next !== (existing[key] ?? "");
      });

      if (attempted.length > 0) {
        return NextResponse.json(
          {
            error:
              "Your legal identity is verified and locked. Contact support to change legal name, registration number, or TIN.",
          },
          { status: 409 }
        );
      }
    }

    const data: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(fields)) {
      if (value === undefined) continue;
      if (typeof value === "string") {
        const trimmed = value.trim();
        data[key] = trimmed === "" && NULLABLE_WHEN_BLANK.has(key) ? null : trimmed;
      } else {
        data[key] = value;
      }
    }

    // displayName is required on the storefront — never let it be blanked.
    if (data.displayName === "" || data.displayName === null) delete data.displayName;

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: "No profile changes were submitted." }, { status: 400 });
    }

    const countryChanging = data.countryCode !== undefined && data.countryCode !== existing.countryCode;
    if (!countryChanging) delete data.countryCode;
    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: "No profile changes were submitted." }, { status: 400 });
    }

    // Under the company lock, so no payment can start between the check and the change.
    const result = await withCompanyLock(companyId, async (tx) => {
      if (countryChanging) {
        const refusal = await countryChangeRefusal(tx, {
          companyId,
          from: existing.countryCode,
          to: data.countryCode as string,
          role: membership?.role ?? null,
          adminAccess,
          verificationStatus: existing.verification?.status,
        });
        if (refusal) return { refusal };
      }
      return { company: await tx.company.update({ where: { id: companyId }, data }) };
    });
    if ("refusal" in result && result.refusal) {
      return NextResponse.json({ error: result.refusal.error }, { status: result.refusal.status });
    }
    const updatedCompany = result.company;

    revalidateTag(HOMEPAGE_CACHE_TAGS.suppliers, "max");

    return NextResponse.json({ success: true, company: updatedCompany });
  } catch (error: any) {
    // registrationNo and tinNumber are unique across companies.
    if (error?.code === "P2002") {
      const target = Array.isArray(error?.meta?.target) ? error.meta.target.join(", ") : "value";
      return NextResponse.json(
        { error: `That ${target} is already registered to another company.` },
        { status: 409 }
      );
    }
    console.error("Error updating company profile:", error);
    return NextResponse.json({ error: "Failed to update company profile." }, { status: 500 });
  }
}
