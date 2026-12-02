import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { adminCreateCompanySchema } from "@/lib/validation/admin-company";
import { READINESS_COMPANY_SELECT, readinessFor } from "@/lib/company-readiness-data";

export async function GET(request: Request) {
  try {
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim();
    const status = searchParams.get("status")?.trim();
    const track = searchParams.get("track")?.trim();

    const companies = await prisma.company.findMany({
      where: {
        ...(status ? { status: status as any } : {}),
        ...(track ? { businessTrack: track as any } : {}),
        ...(search
          ? {
              OR: [
                { displayName: { contains: search, mode: "insensitive" } },
                { legalName: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
                { city: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      select: {
        ...READINESS_COMPANY_SELECT,
        id: true,
        displayName: true,
        legalName: true,
        businessTrack: true,
        region: true,
        countryCode: true,
        isTrustBadge: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            b2bProducts: true,
            localProducts: true,
            members: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const readiness = await readinessFor(companies);

    return NextResponse.json({
      success: true,
      companies: companies.map((company) => {
        const r = readiness.get(company.id);
        return {
          id: company.id,
          displayName: company.displayName,
          legalName: company.legalName,
          businessTrack: company.businessTrack,
          city: company.city,
          region: company.region,
          countryCode: company.countryCode,
          phone: company.phone,
          email: company.email,
          status: company.status,
          isTrustBadge: company.isTrustBadge,
          logoUrl: company.logoUrl,
          createdAt: company.createdAt,
          updatedAt: company.updatedAt,
          _count: company._count,
          readiness: r
            ? {
                percent: r.percent,
                publicReady: r.publicReady,
                missingRequired: r.missingRequired.map((item) => item.label),
              }
            : null,
        };
      }),
    });
  } catch (error: any) {
    console.error("Error in GET /api/admin/companies:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to fetch companies" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const body = await request.json().catch(() => null);
    const parsed = adminCreateCompanySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid company payload" },
        { status: 400 }
      );
    }

    const {
      displayName,
      legalName,
      businessTrack,
      city,
      region,
      countryCode,
      phone,
      email,
      status,
    } = parsed.data;

    const newCompany = await prisma.company.create({
      data: {
        displayName,
        legalName: legalName || displayName,
        businessTrack,
        city: city || null,
        region: region || null,
        countryCode: countryCode.toUpperCase(),
        phone: phone || null,
        email: email || null,
        status: status as any,
      },
    });

    return NextResponse.json({ success: true, company: newCompany }, { status: 201 });
  } catch (error: any) {
    console.error("Error in POST /api/admin/companies:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to create company" },
      { status: 500 }
    );
  }
}
