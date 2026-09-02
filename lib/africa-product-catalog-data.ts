import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import { getAppwritePreviewUrl } from "@/lib/image-delivery";
import { Prisma } from "@prisma/client";

export const AFRICA_CATALOG_CACHE_TAGS = {
  products: "africa-catalog-products",
} as const;

export interface AfricaCatalogFilters {
  q?: string;
  category?: string;
  country?: string;
  page?: number;
  limit?: number;
}

const DEFAULT_AFRICA_BASELINE = [
  {
    legacyId: "africa-seed-1",
    title: "Tractor 100HP Heavy Duty",
    price: "ETB 2,850,000",
    category: "Machinery",
    country: "Nigeria",
    countryCode: "ng",
    flag: "🇳🇬",
    image: "/images/tractor-100hp.png",
    seller: "Dangote Agri Equipment Ltd",
    productUrl: null,
    moq: "1 unit",
    description: "Heavy agricultural machinery designed for large-scale farm operations, high torque engine, and tropicalized cooling system.",
    status: "APPROVED" as const,
  },
  {
    legacyId: "africa-seed-2",
    title: "Premium Grade A Cocoa Beans",
    price: "ETB 125 / kg",
    category: "Agriculture",
    country: "Ghana",
    countryCode: "gh",
    flag: "🇬🇭",
    image: "/images/cocoa-beans.png",
    seller: "Ashanti Cocoa Exporters",
    productUrl: null,
    moq: "500 kg",
    description: "Sun-dried premium Grade A cocoa beans sourced directly from Ashanti region farms, ideal for high-end chocolate production.",
    status: "APPROVED" as const,
  },
  {
    legacyId: "africa-seed-3",
    title: "Ethiopian Specialty Arabica Coffee Beans",
    price: "ETB 240 / kg",
    category: "Agriculture",
    country: "Ethiopia",
    countryCode: "et",
    flag: "🇪🇹",
    image: "/ethiopian_coffee.png",
    seller: "Sidama Coffee Farmers Cooperative Union",
    productUrl: null,
    moq: "1,000 kg",
    description: "Washed Grade 1 Specialty Arabica Coffee with floral aroma, citrus acidity, and cupping score 88+.",
    status: "APPROVED" as const,
  },
  {
    legacyId: "africa-seed-4",
    title: "Kenyan High-Grown Black Tea CTC",
    price: "ETB 180 / kg",
    category: "Agriculture",
    country: "Kenya",
    countryCode: "ke",
    flag: "🇰🇪",
    image: "/images/kenyan-tea.png",
    seller: "Kericho Tea Exporters Co-op",
    productUrl: null,
    moq: "250 kg",
    description: "Rich, brisk, high-altitude Kenyan CTC black tea harvested from Kericho highlands.",
    status: "APPROVED" as const,
  },
  {
    legacyId: "africa-seed-5",
    title: "Egyptian Long-Staple Cotton Fabrics",
    price: "ETB 380 / meter",
    category: "Textile",
    country: "Egypt",
    countryCode: "eg",
    flag: "🇪🇬",
    image: "/images/egyptian-cotton.png",
    seller: "Nile Weaving & Textile Mills",
    productUrl: null,
    moq: "100 meters",
    description: "Authentic 100% Giza Egyptian long-staple combed cotton fabrics, ultra-soft and durable for luxury garments.",
    status: "APPROVED" as const,
  },
  {
    legacyId: "africa-seed-6",
    title: "South African Raw Macadamia Nuts",
    price: "ETB 450 / kg",
    category: "Agriculture",
    country: "South Africa",
    countryCode: "za",
    flag: "🇿🇦",
    image: "/images/macadamia-nuts.png",
    seller: "Limpopo Agri Producers Ltd",
    productUrl: null,
    moq: "100 kg",
    description: "Style 1 whole raw macadamia nut kernels, vacuum packaged for export freshness.",
    status: "APPROVED" as const,
  },
  {
    legacyId: "africa-seed-7",
    title: "Solar-Powered Irrigation Pump Systems",
    price: "ETB 145,000",
    category: "Machinery",
    country: "Kenya",
    countryCode: "ke",
    flag: "🇰🇪",
    image: "/images/solar-pump.png",
    seller: "Savannah Solar Tech Ltd",
    productUrl: null,
    moq: "2 sets",
    description: "5KW off-grid solar submersible water pump system for agricultural irrigation with smart MPPT controller.",
    status: "APPROVED" as const,
  },
  {
    legacyId: "africa-seed-8",
    title: "Raw Organic Shea Butter Unrefined",
    price: "ETB 160 / kg",
    category: "Agriculture",
    country: "Ghana",
    countryCode: "gh",
    flag: "🇬🇭",
    image: "/images/shea-butter.png",
    seller: "Tamale Women Cooperative Union",
    productUrl: null,
    moq: "50 kg",
    description: "100% Grade A unrefined ivory shea butter, cold pressed by hand in Tamale, Ghana.",
    status: "APPROVED" as const,
  },
  {
    legacyId: "africa-seed-9",
    title: "Ugandan Bourbon Vanilla Beans",
    price: "ETB 3,200 / kg",
    category: "Agriculture",
    country: "Uganda",
    countryCode: "ug",
    flag: "🇺🇬",
    image: "/images/vanilla-beans.png",
    seller: "Rwenzori Spice Exporters",
    productUrl: null,
    moq: "5 kg",
    description: "Moist, aromatic Grade A Bourbon vanilla pods from the Rwenzori foothills, vanillin content > 2.0%.",
    status: "APPROVED" as const,
  },
  {
    legacyId: "africa-seed-10",
    title: "Granite & Marble Slabs Construction Grade",
    price: "ETB 1,850 / sqm",
    category: "Building",
    country: "South Africa",
    countryCode: "za",
    flag: "🇿🇦",
    image: "/images/granite-slabs.png",
    seller: "Transvaal Stone & Marble Quarries",
    productUrl: null,
    moq: "50 sqm",
    description: "Polished natural South African granite slabs suitable for commercial building facades and countertops.",
    status: "APPROVED" as const,
  }
];

export const getAfricaProductCatalogData = async (filters: AfricaCatalogFilters) => {
  const { q, category, country, page = 1, limit = 24 } = filters;
  const skip = (page - 1) * limit;

  // Custom cache key based on query filters
  const cacheKey = `africa-catalog-v2-${q || "all"}-${category || "all"}-${country || "all"}-${page}-${limit}`;

  const fetcher = unstable_cache(
    async () => {
      // Auto seed if total count in db is 0
      const existingCount = await prisma.africaProduct.count();
      if (existingCount === 0) {
        try {
          await prisma.africaProduct.createMany({
            data: DEFAULT_AFRICA_BASELINE,
            skipDuplicates: true,
          });
        } catch (seedError) {
          console.error("Auto-seeding baseline Africa products failed:", seedError);
        }
      }

      const where: Record<string, any> = {
        status: "APPROVED",
      };

      if (q && q.trim() !== "") {
        const queryTerm = q.trim();
        where.OR = [
          { title: { contains: queryTerm, mode: "insensitive" } },
          { description: { contains: queryTerm, mode: "insensitive" } },
          { seller: { contains: queryTerm, mode: "insensitive" } },
        ];
      }

      if (category && category !== "All") {
        where.category = { contains: category, mode: "insensitive" };
      }

      if (country && country !== "All Countries" && country !== "all") {
        where.OR = [
          { country: { contains: country, mode: "insensitive" } },
          { countryCode: { equals: country.toLowerCase(), mode: "insensitive" } },
        ];
      }

      const [totalCount, rawProducts] = await Promise.all([
        prisma.africaProduct.count({ where }),
        prisma.africaProduct.findMany({
          where,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip,
          take: limit,
          select: {
            id: true,
            title: true,
            description: true,
            category: true,
            price: true,
            priceAmount: true,
            moq: true,
            country: true,
            countryCode: true,
            flag: true,
            image: true,
            seller: true,
            productUrl: true,
          },
        }),
      ]);

      const products = rawProducts.map((p) => {
        let numericPrice = 1200;
        if (p.priceAmount) {
          numericPrice = Number(p.priceAmount);
        } else {
          const match = p.price.replace(/,/g, "").match(/\d+(\.\d+)?/);
          if (match) numericPrice = parseFloat(match[0]);
        }

        return {
          id: p.id,
          title: p.title,
          description: p.description || "",
          category: p.category,
          price: p.price,
          numericPrice,
          moq: p.moq || "10 units",
          country: p.country,
          countryCode: p.countryCode,
          flag: p.flag || "🌍",
          image: getAppwritePreviewUrl(p.image, 500),
          seller: p.seller,
          contact: p.productUrl || "0904944444",
          verified: true,
          rating: 4.8,
          reviews: 12 + (p.title.charCodeAt(0) % 30),
        };
      });

      return {
        products,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limit)),
        currentPage: page,
        hasMore: skip + limit < totalCount,
      };
    },
    [cacheKey],
    {
      tags: [AFRICA_CATALOG_CACHE_TAGS.products],
      revalidate: 60,
    }
  );

  return fetcher();
};
