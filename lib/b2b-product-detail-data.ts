import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import { getAppwritePreviewUrl } from "@/lib/image-delivery";
import { resolveInternationalB2BCategory } from "@/lib/marketplace-product-categories";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-data";
import type { B2BProductDetail } from "@/features/marketplaces/components/b2b-product-detail-client";
import { SELLER_NOT_LOCKED } from "@/lib/company-lock";

const queryB2BProductDetail = unstable_cache(
  async (id: string): Promise<B2BProductDetail | null> => {
    const product = await prisma.b2bProduct.findFirst({
      where: { id, status: "APPROVED", AND: [SELLER_NOT_LOCKED] },
      select: {
        id: true,
        companyId: true,
        productName: true,
        description: true,
        quality: true,
        transaction: true,
        categoryId: true,
        price: true,
        quantity: true,
        destination: true,
        location: true,
        images: true,
        image: true,
        paymentTerm: true,
        contact: true,
        email: true,
        company: { select: { displayName: true, legalName: true, city: true, region: true } },
      },
    });
    if (!product) return null;

    const title = product.productName.trim() || "Export Commodity";
    const quality = product.quality?.trim() || "Export Quality";
    const fallbackImage = "/images/spices-bundle.png";
    const storedImages = Array.isArray(product.images)
      ? product.images.filter((image): image is string => typeof image === "string" && image.length > 0)
      : [];
    const gallerySources = [product.image, ...storedImages].filter(
      (image, index, images): image is string => Boolean(image) && images.indexOf(image) === index,
    );
    const gallery = (gallerySources.length ? gallerySources : [fallbackImage]).map((image) =>
      getAppwritePreviewUrl(image, 1200, 82),
    );
    const supplierName = product.company?.displayName || product.company?.legalName || "Verified Ethiopian Supplier";
    const location = product.location || product.company?.city || product.company?.region || "Ethiopia";

    return {
      id: product.id,
      companyId: product.companyId,
      title,
      subtitle: quality,
      category: resolveInternationalB2BCategory(product),
      country: location,
      price: product.price || "Inquire for Bulk Price",
      moq: product.quantity || "1 Container",
      leadTime: "7 - 14 Days",
      port: product.destination || "Djibouti Port / Air Freight",
      paymentTerms: product.paymentTerm || "L/C, T/T, Escrow",
      badge: "Approved",
      badgeColor: "bg-emerald-700 text-white",
      mainImage: gallery[0],
      gallery,
      tierPricing: [
        { quantity: product.quantity || "1 Container", price: product.price || "Market Rate" },
        { quantity: "2+ Containers", price: "Wholesale Rate" },
      ],
      specs: {
        "Product Title": title,
        "Grade / Quality": quality,
        "Transaction Role": product.transaction === "BUYER_RFQ" ? "Buyer" : "Seller",
        "Destination Port": product.destination || "Djibouti Port",
        "Payment Term": product.paymentTerm || "Negotiable",
        "Contact Phone": product.contact,
        "Contact Email": product.email || "info@tradethiopia.com",
        Origin: location,
      },
      supplier: {
        name: supplierName,
        verified: true,
        years: 0,
        businessType: "Exporter & Wholesale Supplier",
        responseRate: "Verified",
        location,
        certifications: [],
      },
      description:
        product.description ||
        `Official export-grade listing for ${title} (${quality}). Contact the verified supplier for specifications and shipment terms.`,
    };
  },
  ["b2b-product-detail-v1"],
  { revalidate: 60, tags: [HOMEPAGE_CACHE_TAGS.products] },
);

export async function getB2BProductDetail(id: string) {
  if (!id || id.length > 128) return null;
  try {
    return await queryB2BProductDetail(id);
  } catch (error) {
    console.error("B2B product detail data failed:", error);
    return null;
  }
}

export interface RelatedB2BProduct {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  price: string;
  moq: string;
  image: string;
  location: string;
  supplierName: string;
  verified: boolean;
}

const queryRelatedB2BProducts = unstable_cache(
  async (category: string, currentId: string, limit: number): Promise<RelatedB2BProduct[]> => {
    const rows = await prisma.b2bProduct.findMany({
      where: {
        status: "APPROVED",
        id: { not: currentId },
        AND: [SELLER_NOT_LOCKED],
      },
      take: 24,
      select: {
        id: true,
        productName: true,
        quality: true,
        categoryId: true,
        price: true,
        quantity: true,
        location: true,
        image: true,
        images: true,
        company: { select: { displayName: true, legalName: true, city: true, region: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    const mapped: RelatedB2BProduct[] = rows.map((p) => {
      const prodCategory = resolveInternationalB2BCategory(p);
      const title = p.productName.trim() || "Export Commodity";
      const quality = p.quality?.trim() || "Export Quality";
      const supplierName = p.company?.displayName || p.company?.legalName || "Verified Supplier";
      const location = p.location || p.company?.city || p.company?.region || "Ethiopia";
      const storedImages = Array.isArray(p.images)
        ? p.images.filter((img): img is string => typeof img === "string" && img.length > 0)
        : [];
      const imageSource = p.image || storedImages[0] || "/images/spices-bundle.png";

      return {
        id: p.id,
        title,
        subtitle: quality,
        category: prodCategory,
        price: p.price || "Inquire for Price",
        moq: p.quantity || "1 Container",
        image: getAppwritePreviewUrl(imageSource, 600, 80),
        location,
        supplierName,
        verified: true,
      };
    });

    const categoryNorm = category.toLowerCase().trim();
    const inSameCategory = mapped.filter(
      (p) =>
        p.category.toLowerCase().includes(categoryNorm) ||
        categoryNorm.includes(p.category.toLowerCase()),
    );
    const others = mapped.filter((p) => !inSameCategory.some((item) => item.id === p.id));

    return [...inSameCategory, ...others].slice(0, limit);
  },
  ["b2b-product-related-v1"],
  { revalidate: 60, tags: [HOMEPAGE_CACHE_TAGS.products] },
);

export async function getRelatedB2BProducts(category: string, currentId: string, limit = 10) {
  try {
    return await queryRelatedB2BProducts(category, currentId, limit);
  } catch (error) {
    console.error("Related B2B products query failed:", error);
    return [];
  }
}

