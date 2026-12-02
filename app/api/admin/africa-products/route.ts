import { NextResponse } from "next/server";
import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { getSession, isAdminUser, requireAdminApi } from "@/lib/require-admin";
import { getPageInfo, parseProductPageQuery } from "@/lib/validation/product-query";
import { parsePriceAmount } from "@/lib/parse-price-amount";
import { revalidateTag } from "next/cache";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-data";
import {
  africaListingCreateSchema,
  africaListingPatchSchema,
  type AfricaListingPatchInput,
} from "@/features/africa-trade/policy/admin-listing";
import { isDemoLegacyId, publicCatalogListingWhere } from "@/features/africa-trade/policy/listing-visibility";
import { countryName } from "@/features/africa-trade/data/countries";
import { revalidateAfricaTrade } from "@/features/africa-trade/server/cache-tags";

/**
 * Admin management of Africa Trade catalogue listings (AfricaProduct).
 *
 * - GET is also read by the public admin-products UI for APPROVED rows; only
 *   admins see demo/pending/rejected/archived rows.
 * - Writes are Zod-validated (audit H4), a linked supplier company must exist
 *   and not be suspended, and DELETE archives instead of deleting so no
 *   listing, saved-product or lead history is ever destroyed.
 * - Every write invalidates the Africa Trade caches.
 * - Database failures return 500 instead of a misleading empty 200 (audit M3).
 */

function flagFor(code: string): string {
  return /^[a-z]{2}$/.test(code)
    ? String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
    : "🌍";
}

const adminSelect = {
  id: true,
  legacyId: true,
  title: true,
  price: true,
  category: true,
  country: true,
  countryCode: true,
  flag: true,
  image: true,
  images: true,
  seller: true,
  productUrl: true,
  moq: true,
  description: true,
  isLatest: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  companyId: true,
  company: { select: { id: true, displayName: true, status: true } },
  currency: true,
  priceUnit: true,
  priceTiers: true,
  availability: true,
  leadTimeDays: true,
  supplyCapacity: true,
  packaging: true,
  hsCode: true,
  incoterms: true,
  loadingPort: true,
  samplesAvailable: true,
  certifications: true,
} satisfies Prisma.AfricaProductSelect;

type AdminRow = Prisma.AfricaProductGetPayload<{ select: typeof adminSelect }>;

function toAdminItem(row: AdminRow) {
  return {
    ...row,
    // Legacy contact/reference value as entered; no invented fallback number.
    contact: row.productUrl ?? null,
    isDemo: isDemoLegacyId(row.legacyId),
  };
}

function invalidate(isLatestChanged: boolean) {
  revalidateAfricaTrade();
  if (isLatestChanged) revalidateTag(HOMEPAGE_CACHE_TAGS.products, "max");
}

/** A supplier company may own Africa listings only when it exists and is not suspended/rejected. */
async function checkLinkableCompany(companyId: string | null | undefined) {
  if (!companyId) return null;
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { id: true, status: true },
  });
  if (!company) return "That supplier company does not exist.";
  if (company.status === "SUSPENDED" || company.status === "REJECTED") {
    return "A suspended or rejected company cannot own listings.";
  }
  return null;
}

function validationError(error: { issues: { message: string; path: PropertyKey[] }[] }) {
  const issue = error.issues[0];
  return NextResponse.json(
    {
      error: issue?.message || "Invalid Africa listing.",
      field: issue?.path.map(String).join(".") || null,
      details: error.issues.map((item) => ({ path: item.path.map(String).join("."), message: item.message })),
    },
    { status: 400 },
  );
}

function tradeData(input: Omit<AfricaListingPatchInput, "id">) {
  return {
    ...(input.currency !== undefined && { currency: input.currency }),
    ...(input.priceUnit !== undefined && { priceUnit: input.priceUnit }),
    ...(input.priceTiers !== undefined && {
      priceTiers: input.priceTiers === null ? Prisma.DbNull : (input.priceTiers as Prisma.InputJsonValue),
    }),
    ...(input.images !== undefined && { images: input.images }),
    ...(input.availability !== undefined && { availability: input.availability }),
    ...(input.leadTimeDays !== undefined && { leadTimeDays: input.leadTimeDays }),
    ...(input.supplyCapacity !== undefined && { supplyCapacity: input.supplyCapacity }),
    ...(input.packaging !== undefined && { packaging: input.packaging }),
    ...(input.hsCode !== undefined && { hsCode: input.hsCode }),
    ...(input.incoterms !== undefined && { incoterms: input.incoterms }),
    ...(input.loadingPort !== undefined && { loadingPort: input.loadingPort }),
    ...(input.samplesAvailable !== undefined && { samplesAvailable: input.samplesAvailable }),
    ...(input.certifications !== undefined && {
      certifications: input.certifications === null ? Prisma.DbNull : (input.certifications as Prisma.InputJsonValue),
    }),
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsedPage = parseProductPageQuery(searchParams);
  if (!parsedPage.success) {
    return NextResponse.json(
      { error: "Invalid product query", details: parsedPage.error.flatten() },
      { status: 400 },
    );
  }
  const { id: idParam, cursor, limit, search, category, country } = parsedPage.data;
  const statusParam = searchParams.get("status")?.toUpperCase() ?? null;
  const isPublicQuery = !statusParam || statusParam === "APPROVED";

  if (!isPublicQuery) {
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;
  }

  // Admins see every row (demo rows flagged); everyone else sees only what
  // the public catalogue shows.
  const session = await getSession();
  const isAdmin = Boolean(session?.user && isAdminUser(session.user as { id: string; role?: string | null }));

  const and: Prisma.AfricaProductWhereInput[] = [];
  if (idParam) and.push({ id: idParam });
  if (statusParam === "ALL") {
    and.push({ status: { not: "ARCHIVED" } });
  } else if (statusParam && ["APPROVED", "PENDING", "REJECTED", "ARCHIVED"].includes(statusParam)) {
    and.push({ status: statusParam as "APPROVED" | "PENDING" | "REJECTED" | "ARCHIVED" });
  } else if (statusParam) {
    return NextResponse.json({ error: "Invalid status filter." }, { status: 400 });
  } else {
    and.push({ status: "APPROVED" });
  }
  if (category && category !== "ALL") and.push({ category: { contains: category, mode: "insensitive" } });
  if (country) and.push({ country: { contains: country, mode: "insensitive" } });
  if (search) {
    and.push({
      OR: [
        { title: { contains: search, mode: "insensitive" } },
        { seller: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { country: { contains: search, mode: "insensitive" } },
      ],
    });
  }

  const where: Prisma.AfricaProductWhereInput = isAdmin ? { AND: and } : publicCatalogListingWhere({ AND: and });

  try {
    const products = await prisma.africaProduct.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      cursor: cursor && !idParam ? { id: cursor } : undefined,
      skip: cursor && !idParam ? 1 : 0,
      take: idParam ? 1 : limit + 1,
      select: adminSelect,
    });

    const { page, pagination } = getPageInfo(products.map(toAdminItem), idParam ? 1 : limit);
    return NextResponse.json(
      {
        products: page,
        total: page.length,
        pagination: idParam ? { limit: 1, hasMore: false, nextCursor: null } : pagination,
        source: "DATABASE",
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET /api/admin/africa-products failed:", error);
    return NextResponse.json({ error: "Africa products could not be loaded." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const body = await request.json().catch(() => null);
  // Older admin clients sent `productName` / `destination`; accept them as aliases.
  if (body && typeof body === "object") {
    body.title ??= body.productName;
    body.country ??= body.destination;
  }
  const parsed = africaListingCreateSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const input = parsed.data;

  const companyError = await checkLinkableCompany(input.companyId);
  if (companyError) return NextResponse.json({ error: companyError, field: "companyId" }, { status: 400 });

  try {
    const created = await prisma.africaProduct.create({
      data: {
        title: input.title,
        price: input.price ?? "",
        priceAmount: parsePriceAmount(input.price),
        category: input.category,
        country: countryName(input.country),
        countryCode: input.country,
        flag: flagFor(input.country),
        image: input.image ?? "",
        seller: input.seller ?? "",
        productUrl: input.contact ?? input.productUrl ?? null,
        moq: input.moq ?? null,
        description: input.description ?? null,
        // New catalogue rows are reviewed before going public unless the admin
        // explicitly approves them.
        status: input.status ?? "PENDING",
        isLatest: input.isLatest ?? false,
        companyId: input.companyId ?? null,
        ...tradeData(input),
      },
      select: adminSelect,
    });

    invalidate(Boolean(input.isLatest));
    return NextResponse.json(
      { product: toAdminItem(created), message: "Africa product created" },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/admin/africa-products failed:", error);
    return NextResponse.json({ error: "The Africa product could not be created." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const body = await request.json().catch(() => null);
  const parsed = africaListingPatchSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const input = parsed.data;

  if (input.companyId) {
    const companyError = await checkLinkableCompany(input.companyId);
    if (companyError) return NextResponse.json({ error: companyError, field: "companyId" }, { status: 400 });
  }

  const contact = input.contact !== undefined ? input.contact : input.productUrl;

  try {
    const updated = await prisma.africaProduct.update({
      where: { id: input.id },
      data: {
        ...(input.status && { status: input.status }),
        ...(input.title && { title: input.title }),
        ...(input.price !== undefined && { price: input.price ?? "", priceAmount: parsePriceAmount(input.price) }),
        ...(input.category && { category: input.category }),
        ...(input.country && {
          country: countryName(input.country),
          countryCode: input.country,
          flag: flagFor(input.country),
        }),
        ...(input.seller !== undefined && { seller: input.seller ?? "" }),
        ...(input.moq !== undefined && { moq: input.moq }),
        ...(input.image !== undefined && input.image !== "" && { image: input.image }),
        ...(input.description !== undefined && { description: input.description }),
        ...(contact !== undefined && { productUrl: contact }),
        ...(input.isLatest !== undefined && { isLatest: input.isLatest }),
        ...(input.companyId !== undefined && { companyId: input.companyId }),
        ...tradeData(input),
      },
      select: adminSelect,
    });

    invalidate(input.isLatest !== undefined);
    return NextResponse.json({ product: toAdminItem(updated), message: "Africa product updated" }, { status: 200 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "Africa product not found." }, { status: 404 });
    }
    console.error("PATCH /api/admin/africa-products failed:", error);
    return NextResponse.json({ error: "The Africa product could not be updated." }, { status: 500 });
  }
}

/**
 * Archives a listing (status ARCHIVED). Rows are never deleted: saved products,
 * inquiry history and audit trails stay intact, and an admin can restore the
 * listing by setting its status again.
 */
export async function DELETE(request: Request) {
  const authResult = await requireAdminApi();
  if ("error" in authResult) return authResult.error;

  const id = new URL(request.url).searchParams.get("id")?.trim();
  if (!id || id.length > 64) {
    return NextResponse.json({ error: "Product ID is required" }, { status: 400 });
  }

  try {
    await prisma.africaProduct.update({ where: { id }, data: { status: "ARCHIVED", isLatest: false } });
    invalidate(true);
    return NextResponse.json({ message: "Africa product archived", archived: true }, { status: 200 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "Africa product not found." }, { status: 404 });
    }
    console.error("DELETE /api/admin/africa-products failed:", error);
    return NextResponse.json({ error: "The Africa product could not be archived." }, { status: 500 });
  }
}
