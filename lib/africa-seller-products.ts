import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { B2B_CATEGORIES } from "@/lib/listing-options";
import { africaSellerProductWhere } from "@/lib/marketplace-seller-where";

// The pure where-builders live in lib/marketplace-seller-where.ts (no Prisma
// client import, so policy code and unit tests can use them). Re-exported
// here so existing importers keep working unchanged.
export {
  africaSellerProductWhere,
  b2bPostMarketplaceWhere,
  marketplaceSellerProductWhere,
} from "@/lib/marketplace-seller-where";

export const africaSellerProductSelect = {
  id: true,
  productName: true,
  description: true,
  categoryId: true,
  price: true,
  priceAmount: true,
  quantity: true,
  image: true,
  company: { select: { displayName: true, countryCode: true } },
} satisfies Prisma.B2bProductSelect;

type AfricaSellerRow = Prisma.B2bProductGetPayload<{ select: typeof africaSellerProductSelect }>;

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

function countryOf(code: string) {
  const upper = (code || "ET").toUpperCase();
  let country = upper;
  try {
    country = regionNames.of(upper) ?? upper;
  } catch {
    // Invalid region code: keep the raw code.
  }
  const flag = /^[A-Z]{2}$/.test(upper)
    ? String.fromCodePoint(...[...upper].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
    : "🌍";
  return { country, countryCode: upper.toLowerCase(), flag };
}

/** Maps a seller B2bProduct onto the AfricaProduct card fields. */
export function toAfricaCard(row: AfricaSellerRow) {
  return {
    id: row.id,
    title: row.productName,
    description: row.description,
    category: B2B_CATEGORIES.find((c) => c.id === row.categoryId)?.name ?? "General",
    price: row.price || "Inquire for price",
    priceAmount: row.priceAmount == null ? null : Number(row.priceAmount),
    moq: row.quantity,
    image: row.image || "/images/africa-marketplace-hero.png",
    seller: row.company?.displayName ?? "TradeEthiopia supplier",
    ...countryOf(row.company?.countryCode ?? "ET"),
  };
}

/** True when the id is a seller post currently shown on the Africa marketplace. */
export async function isAfricaSellerProduct(id: string) {
  return (await prisma.b2bProduct.count({ where: africaSellerProductWhere({ id }) })) > 0;
}
