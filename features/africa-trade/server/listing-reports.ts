import prisma from "@/lib/prisma";
import { getMarketplaceProductUrl } from "@/lib/marketplace-product-url";
import { Prisma } from "@/app/generated/prisma/client";
import { createAdminNotifications } from "@/features/notifications/server/notify";
import { publicCatalogListingWhere, publicSellerListingWhere } from "../policy/listing-visibility";
import { LISTING_REPORT_REASON_LABELS, type ListingReportInput } from "../policy/listing-report";

export type CreateReportResult =
  | { ok: true; reportId: string }
  | { ok: false; status: 404 | 409; error: string; code: string };

/**
 * Stores a buyer's report on a PUBLIC listing and alerts admins in-app.
 * One report per account per listing: the unique index decides, so two
 * parallel submissions cannot both succeed (the loser gets 409).
 */
export async function createListingReport(
  listingId: string,
  input: ListingReportInput,
  reporterUserId: string,
): Promise<CreateReportResult> {
  const listing =
    input.source === "catalog"
      ? await prisma.africaProduct.findFirst({ where: publicCatalogListingWhere({ id: listingId }), select: { id: true, title: true } })
      : await prisma.b2bProduct.findFirst({ where: publicSellerListingWhere({ id: listingId }), select: { id: true, productName: true } });
  if (!listing) {
    return { ok: false, status: 404, error: "This listing is no longer available.", code: "LISTING_NOT_FOUND" };
  }
  const title = "title" in listing ? listing.title : listing.productName;

  try {
    const report = await prisma.$transaction(async (tx) => {
      const created = await tx.listingReport.create({
        data: {
          reporterUserId,
          africaProductId: input.source === "catalog" ? listing.id : null,
          b2bProductId: input.source === "seller" ? listing.id : null,
          reason: input.reason,
          details: input.details || null,
        },
        select: { id: true },
      });
      // Same transaction: a stored report always has its admin alert.
      await createAdminNotifications(tx, [
        {
          eventKey: `listing-report:${created.id}`,
          type: "LISTING_REPORT",
          title: `Listing reported: ${title}`.slice(0, 180),
          body: `${LISTING_REPORT_REASON_LABELS[input.reason]}${input.details ? ` · ${input.details}` : ""}`.slice(0, 300),
          link: "/dashboard/reports",
        },
      ]);
      return created;
    });
    return { ok: true, reportId: report.id };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, status: 409, error: "You have already reported this listing. Our team is reviewing it.", code: "ALREADY_REPORTED" };
    }
    throw error;
  }
}

export interface AdminListingReport {
  id: string;
  reason: string;
  reasonLabel: string;
  details: string | null;
  status: string;
  resolutionNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
  reporter: { id: string; name: string; email: string } | null;
  listing: { source: "catalog" | "seller"; id: string; title: string; href: string; status: string } | null;
}

/** Reports for the admin queue, open first then newest. */
export async function listListingReports(status: "OPEN" | "ACTION_TAKEN" | "DISMISSED" | "ALL"): Promise<AdminListingReport[]> {
  const rows = await prisma.listingReport.findMany({
    where: status === "ALL" ? {} : { status },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 300,
    include: {
      reporter: { select: { id: true, name: true, email: true } },
      africaProduct: { select: { id: true, title: true, status: true } },
      b2bProduct: { select: { id: true, productName: true, status: true } },
    },
  });
  return rows.map((row) => ({
    id: row.id,
    reason: row.reason,
    reasonLabel: LISTING_REPORT_REASON_LABELS[row.reason],
    details: row.details,
    status: row.status,
    resolutionNote: row.resolutionNote,
    createdAt: row.createdAt.toISOString(),
    reviewedAt: row.reviewedAt?.toISOString() ?? null,
    reporter: row.reporter,
    listing: row.africaProduct
      ? { source: "catalog", id: row.africaProduct.id, title: row.africaProduct.title, href: getMarketplaceProductUrl("africa", row.africaProduct.id), status: row.africaProduct.status }
      : row.b2bProduct
        ? { source: "seller", id: row.b2bProduct.id, title: row.b2bProduct.productName, href: getMarketplaceProductUrl("africa", row.b2bProduct.id), status: row.b2bProduct.status }
        : null,
  }));
}

/** Closes an OPEN report. Compare-and-set on status, so two admins cannot both decide it. */
export async function decideListingReport(
  id: string,
  status: "ACTION_TAKEN" | "DISMISSED",
  resolutionNote: string,
  adminUserId: string,
): Promise<"updated" | "not_found" | "already_decided"> {
  const result = await prisma.listingReport.updateMany({
    where: { id, status: "OPEN" },
    data: { status, resolutionNote: resolutionNote || null, reviewedById: adminUserId, reviewedAt: new Date() },
  });
  if (result.count === 1) return "updated";
  const exists = await prisma.listingReport.findUnique({ where: { id }, select: { id: true } });
  return exists ? "already_decided" : "not_found";
}
