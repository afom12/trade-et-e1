import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import { getAppwritePreviewUrl } from "@/lib/image-delivery";
import { africaSellerProductSelect, marketplaceSellerProductWhere, toAfricaCard } from "@/lib/africa-seller-products";

export const GLOBAL_SELLER_PRODUCTS_CACHE_TAG = "global-marketplace-seller-products";
/** Seller posts shown on the Global Market page. */
export const GLOBAL_SELLER_PRODUCTS_LIMIT = 12;

export type GlobalSellerProduct = ReturnType<typeof toAfricaCard> & { href: string };

/**
 * Seller posts made under a Global Market package (stored as B2bProduct) for
 * the Global Market page, newest first. They open on the B2B product page.
 */
export const getGlobalSellerProducts = unstable_cache(
  async (): Promise<GlobalSellerProduct[]> => {
    const rows = await prisma.b2bProduct.findMany({
      where: marketplaceSellerProductWhere("GLOBAL_MARKET"),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: GLOBAL_SELLER_PRODUCTS_LIMIT,
      select: africaSellerProductSelect,
    });
    return rows.map((row) => {
      const card = toAfricaCard(row);
      return { ...card, image: getAppwritePreviewUrl(card.image, 640), href: `/marketplace/b2b/product/${row.id}` };
    });
  },
  ["global-marketplace-seller-products-v1"],
  // Package activation and expiry take effect within the cache window.
  { revalidate: 60, tags: [GLOBAL_SELLER_PRODUCTS_CACHE_TAG] },
);
