import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthSession } from "@/lib/require-auth";

// Public directory of real suppliers (companies with at least one approved
// listing). Names/contact details are withheld server-side unless the
// signed-in buyer has a SupplierAccessGrant for that company — CSS blur
// alone isn't a real access boundary, so masking happens here, not in the UI.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const trackParam = searchParams.get("track");
  const businessTrack = trackParam === "local_ecommerce" ? "local_ecommerce" : "international_b2b";
  const search = searchParams.get("search")?.trim();

  const session = await getAuthSession();

  const companies = await prisma.company.findMany({
    where: {
      businessTrack,
      status: { in: ["VERIFIED", "PENDING_VERIFICATION"] },
      ...(search ? { displayName: { contains: search, mode: "insensitive" } } : {}),
      OR: [{ b2bProducts: { some: { status: "APPROVED" } } }, { localProducts: { some: { status: "APPROVED" } } }],
    },
    select: {
      id: true,
      displayName: true,
      legalName: true,
      businessTrack: true,
      city: true,
      region: true,
      countryCode: true,
      phone: true,
      email: true,
      status: true,
      _count: {
        select: {
          b2bProducts: { where: { status: "APPROVED" } },
          localProducts: { where: { status: "APPROVED" } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 60,
  });

  let grantedCompanyIds = new Set<string>();
  if (session?.user?.id) {
    const grants = await prisma.supplierAccessGrant.findMany({
      where: { userId: session.user.id, companyId: { in: companies.map((c) => c.id) } },
      select: { companyId: true },
    });
    grantedCompanyIds = new Set(grants.map((g) => g.companyId));
  }

  const suppliers = companies.map((c) => {
    const unlocked = grantedCompanyIds.has(c.id);
    const productCount = c._count.b2bProducts + c._count.localProducts;
    return unlocked
      ? {
          id: c.id,
          unlocked: true as const,
          displayName: c.displayName,
          legalName: c.legalName,
          phone: c.phone,
          email: c.email,
          city: c.city,
          region: c.region,
          verified: c.status === "VERIFIED",
          productCount,
        }
      : {
          id: c.id,
          unlocked: false as const,
          displayName: null,
          legalName: null,
          phone: null,
          email: null,
          city: null,
          region: c.region,
          verified: c.status === "VERIFIED",
          productCount,
        };
  });

  return NextResponse.json({ suppliers });
}
