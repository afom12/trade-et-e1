import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";

export const dynamic = "force-dynamic";

/**
 * Status breakdown for every product marketplace, computed with grouped counts
 * so neither the sidebar badge nor the moderation KPI cards have to load rows.
 *
 * The admin products table folds DRAFT/ARCHIVED into "Rejected", so the
 * rejected bucket here is derived the same way (total - approved - pending) to
 * keep the counts consistent with what the table actually renders.
 */

type StatusTally = { approved: number; pending: number; rejected: number; total: number };

const emptyTally = (): StatusTally => ({ approved: 0, pending: 0, rejected: 0, total: 0 });

type GroupedRow = { status: string; _count: { _all: number } };

function tallyFrom(rows: GroupedRow[]): StatusTally {
  const tally = emptyTally();
  for (const row of rows) {
    const count = row._count._all;
    tally.total += count;
    if (row.status === "APPROVED") tally.approved += count;
    else if (row.status === "PENDING") tally.pending += count;
    else tally.rejected += count;
  }
  return tally;
}

function sumTallies(tallies: StatusTally[]): StatusTally {
  return tallies.reduce((acc, tally) => {
    acc.approved += tally.approved;
    acc.pending += tally.pending;
    acc.rejected += tally.rejected;
    acc.total += tally.total;
    return acc;
  }, emptyTally());
}

export async function GET() {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  try {
    const [b2bRows, localRows, africaRows, pendingPackages, deskInquiries, openReports] = await Promise.all([
      prisma.b2bProduct.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.localProduct.groupBy({ by: ["status", "track"], _count: { _all: true } }),
      prisma.africaProduct.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.newPkgSubscription.count({ where: { status: "PENDING" } }),
      // New inquiries with no supplier company: only the trade desk can answer them.
      prisma.lead.count({ where: { targetCompanyId: null, status: "NEW", source: "PRODUCT_INQUIRY" } }),
      prisma.listingReport.count({ where: { status: "OPEN" } }),
    ]);

    const b2b = tallyFrom(b2bRows);
    const localB2b = tallyFrom(localRows.filter((row) => row.track === "B2B_WHOLESALE"));
    const localB2c = tallyFrom(localRows.filter((row) => row.track === "B2C_RETAIL"));
    const africa = tallyFrom(africaRows);
    const all = sumTallies([b2b, localB2b, localB2c, africa]);

    const byMarketplace = {
      all,
      b2b,
      "local-b2b": localB2b,
      "local-b2c": localB2c,
      africa,
    };

    return NextResponse.json({
      // Pending-only totals — this is what drives the sidebar badge.
      packages: pendingPackages,
      deskInquiries,
      reports: openReports,
      pending: {
        b2b: b2b.pending,
        "local-b2b": localB2b.pending,
        "local-b2c": localB2c.pending,
        africa: africa.pending,
        total: all.pending,
      },
      byMarketplace,
      // Legacy field kept so an older cached client bundle keeps working.
      products: all.pending,
    });
  } catch (err) {
    console.error("Failed to compute admin product counts:", err);
    return NextResponse.json({ error: "Unable to load product counts" }, { status: 503 });
  }
}
