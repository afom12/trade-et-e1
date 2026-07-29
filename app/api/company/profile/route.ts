import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { requireCompanyManager } from "@/lib/company-membership";
import { companyProfileUpdateSchema, LOCKED_AFTER_APPROVAL } from "@/lib/validation/company-profile";

/**
 * Updates a company's own profile.
 *
 * Contact and address details are always editable. Identity fields
 * (legal name, registration number, TIN) are editable only while verification
 * is still pending: once a company has been approved, those values are what
 * the reviewer checked against the uploaded documents, so allowing changes
 * would let a company verify as one entity and then become another.
 */
export async function PATCH(request: Request) {
  const authResult = await requireAuthApi();
  if ("error" in authResult) return authResult.error;
  const { session } = authResult;

  const body = await request.json().catch(() => null);
  const parsed = companyProfileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid profile payload." }, { status: 400 });
  }

  const { companyId, ...fields } = parsed.data;

  const membership = await requireCompanyManager(session.user.id, companyId);
  if (!membership) {
    return NextResponse.json(
      { error: "Only a company owner or admin can edit the company profile." },
      { status: 403 }
    );
  }

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { id: true, verification: { select: { status: true } } },
  });
  if (!company) {
    return NextResponse.json({ error: "Company not found." }, { status: 404 });
  }

  const isApproved = company.verification?.status === "APPROVED";

  // Build the update from defined values only, so omitted fields are untouched.
  const data: Record<string, string | null> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue;
    if (isApproved && (LOCKED_AFTER_APPROVAL as readonly string[]).includes(key)) continue;
    // Empty string clears an optional field; required ones are guarded by zod.
    data[key] = value === "" ? null : value;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No changes to save." }, { status: 400 });
  }

  const attemptedLockedChange =
    isApproved && LOCKED_AFTER_APPROVAL.some((k) => fields[k] !== undefined);

  try {
    const updated = await prisma.company.update({
      where: { id: companyId },
      data,
      select: {
        id: true,
        legalName: true,
        displayName: true,
        registrationNo: true,
        tinNumber: true,
        region: true,
        city: true,
        addressLine1: true,
        addressLine2: true,
        phone: true,
        email: true,
        website: true,
      },
    });

    return NextResponse.json({
      company: updated,
      // Tell the client if we silently skipped locked fields, so the UI can explain.
      lockedFieldsIgnored: attemptedLockedChange,
    });
  } catch (error: unknown) {
    // registrationNo and tinNumber are globally unique across companies.
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      const target = (error as { meta?: { target?: string[] } }).meta?.target?.join(", ") ?? "value";
      return NextResponse.json(
        { error: `That ${target} is already registered to another company.` },
        { status: 409 }
      );
    }
    console.error("Failed to update company profile:", error);
    return NextResponse.json({ error: "Failed to save the profile." }, { status: 500 });
  }
}
