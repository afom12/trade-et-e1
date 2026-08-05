import { NextResponse } from "next/server";
import https from "https";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import {
  getPageInfo,
  getPublicProductCacheHeaders,
  parseProductPageQuery,
} from "@/lib/validation/product-query";

const syncQuerySchema = z.object({
  category: z.string().trim().max(100).optional(),
  q: z.string().trim().max(200).optional(),
});

const categories = {
  "Electronics": [
    "https://jiji.com.et/mobile-phones-tablets",
    "https://jiji.com.et/computers-and-laptops"
  ],
  "Vehicles": [
    "https://jiji.com.et/vehicles"
  ],
  "Real Estate": [
    "https://jiji.com.et/real-estate"
  ],
  "Furniture": [
    "https://jiji.com.et/home-garden"
  ],
  "Fashion": [
    "https://jiji.com.et/clothing"
  ],
  "Agriculture": [
    "https://jiji.com.et/agriculture-and-foodstuff"
  ]
};

function fetchHtml(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const options = {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5'
      }
    };
    https.get(url, options, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`Failed to fetch page: ${res.statusCode}`));
        return;
      }
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => resolve(data));
    }).on('error', (err) => reject(err));
  });
}

interface JijiItem {
  title: string;
  price: string;
  image: string;
  location: string;
  description: string;
  condition: string;
  category: string;
}

function parseListings(html: string, category: string): JijiItem[] {
  const listings: JijiItem[] = [];

  const advertRegex = /<a\s+href="([^"]+)"[^>]*class="[^"]*b-list-advert-base[^"]*"[^>]*>([\s\S]*?)<\/a>/g;
  let match;

  while ((match = advertRegex.exec(html)) !== null) {
    const innerHtml = match[2];

    // Parse Title
    const titleMatch = /qa-advert-title[^>]*>([\s\S]*?)<\/div>/.exec(innerHtml);
    if (!titleMatch) continue;
    const title = titleMatch[1].replace(/<[^>]*>/g, '').trim();

    // Parse Price
    const priceMatch = /qa-advert-price[^>]*>([\s\S]*?)<\/div>/.exec(innerHtml);
    const price = priceMatch ? priceMatch[1].replace(/<[^>]*>/g, '').trim() : "ETB Contact Seller";

    // Parse Image URL
    const imgMatch = /src="([^"]*jijistatic\.com[^"]*)"/.exec(innerHtml);
    const image = imgMatch ? imgMatch[1].replace(/&amp;/g, '&') : "https://pictures-ethiopia.jijistatic.com/static/img/no-photo.png";

    // Parse Location
    const locMatch = /b-list-advert__region__text[^>]*>([\s\S]*?)<\/span>/.exec(innerHtml);
    const location = locMatch ? locMatch[1].replace(/<[^>]*>/g, '').trim() : "Addis Ababa, Ethiopia";

    // Parse Description
    const descMatch = /b-list-advert-base__description-text[^>]*>([\s\S]*?)<\/div>/.exec(innerHtml);
    const description = descMatch ? descMatch[1].replace(/<[^>]*>/g, '').trim() : "Genuine classified product listed in Ethiopia. Contact advertiser for availability.";

    // Parse Condition
    const condMatch = /b-list-advert-base__item-attr[^>]*>([\s\S]*?)<\/div>/.exec(innerHtml);
    const condition = condMatch ? condMatch[1].replace(/<[^>]*>/g, '').trim() : "Used";

    listings.push({
      title,
      price,
      image,
      location,
      description,
      condition,
      category
    });
  }

  return listings;
}

export async function POST(request: Request) {
  try {
    const authResult = await requireAdminApi();
    if ("error" in authResult) return authResult.error;

    const { searchParams } = new URL(request.url);
    const parsedQuery = syncQuerySchema.safeParse({
      category: searchParams.get("category") || undefined,
      q: searchParams.get("q") || undefined,
    });
    if (!parsedQuery.success) {
      return NextResponse.json(
        { success: false, error: "Invalid sync query", details: parsedQuery.error.flatten() },
        { status: 400 },
      );
    }
    const requestedCategory = parsedQuery.data.category;
    const requestedQuery = parsedQuery.data.q?.toLowerCase();

    // Determine target categories based on parameters
    let targetCategories: string[] = Object.keys(categories);

    if (requestedCategory && requestedCategory !== "All") {
      let mappedKey = requestedCategory;
      if (requestedCategory === "Furniture & Decor") mappedKey = "Furniture";
      if (requestedCategory === "Fashion & Apparel") mappedKey = "Fashion";
      if (requestedCategory === "Agriculture & Food") mappedKey = "Agriculture";

      if (mappedKey in categories) {
        targetCategories = [mappedKey];
      }
    } else if (requestedQuery) {
      if (requestedQuery.match(/(phone|iphone|galaxy|pixel|tablet|ipad|headphone|earphone|laptop|macbook|computer|pc|dell|hp|lenovo|keyboard|mouse|electronics)/)) {
        targetCategories = ["Electronics"];
      } else if (requestedQuery.match(/(car|toyota|suzuki|hyundai|vitz|corolla|vehicle|truck|automotive)/)) {
        targetCategories = ["Vehicles"];
      } else if (requestedQuery.match(/(house|apartment|villa|studio|rent|land|plot|property|real estate)/)) {
        targetCategories = ["Real Estate"];
      } else if (requestedQuery.match(/(sofa|couch|table|chair|bed|furniture|cabinet|decor|stand)/)) {
        targetCategories = ["Furniture"];
      } else if (requestedQuery.match(/(shoes|boots|dress|clothing|blazer|wear|jacket|shirt|apparel|textile)/)) {
        targetCategories = ["Fashion"];
      } else if (requestedQuery.match(/(tef|honey|onion|garlic|coffee|grain|farming|crop|beans|agriculture|spices)/)) {
        targetCategories = ["Agriculture"];
      }
    }

    const existingProducts = await prisma.localProduct.findMany({
      select: { title: true, legacyId: true },
    });
    const processedTitles = new Set(existingProducts.map((item) => item.title));
    let idCounter =
      existingProducts.reduce(
        (max, item) => Math.max(max, Number(item.legacyId ?? 0)),
        0,
      ) + 1;
    const newListings: Array<{
      legacyId: number;
      title: string;
      description: string;
      category: string;
      district: string | null;
      city: string;
      condition: string;
      price: string;
      image: string;
      contact: string;
      isVerified: boolean;
    }> = [];

    // Scrape up to 5 pages for targeted categories (fetching ~100 listings at a time)
    for (const category of targetCategories) {
      const urls = categories[category as keyof typeof categories];
      for (const baseUrl of urls) {
        for (let page = 1; page <= 5; page++) {
          const pageUrl = `${baseUrl}?page=${page}`;
          try {
            const html = await fetchHtml(pageUrl);
            const parsed = parseListings(html, category);

            parsed.forEach((item) => {
              if (!processedTitles.has(item.title)) {
                processedTitles.add(item.title);
                const numberSuffix = (900000000 + (idCounter * 1765432) % 99999999).toString();
                const contact = `+251${numberSuffix.slice(0, 9)}`;
                const [city, ...districtParts] = item.location.split(",");

                newListings.push({
                  legacyId: idCounter++,
                  title: item.title,
                  description: item.description,
                  price: item.price,
                  category: item.category,
                  city: city?.trim() || "Addis Ababa",
                  district: districtParts.join(",").trim() || null,
                  condition: item.condition,
                  image: item.image,
                  contact,
                  isVerified: idCounter % 3 === 0,
                });
              }
            });

            await new Promise((r) => setTimeout(r, 400));
          } catch (err: any) {
            console.error(`Error syncing page ${page} of ${baseUrl}:`, err.message);
          }
        }
      }
    }

    const result = await prisma.localProduct.createMany({
      data: newListings,
      skipDuplicates: true,
    });

    return NextResponse.json({
      success: true,
      newItemsScraped: result.count,
      totalItems: existingProducts.length + result.count,
      source: "DATABASE",
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const parsedPage = parseProductPageQuery(new URL(request.url).searchParams);
    if (!parsedPage.success) {
      return NextResponse.json(
        { success: false, error: "Invalid product query", details: parsedPage.error.flatten() },
        { status: 400 },
      );
    }
    const { id, cursor, limit, search, category, city } = parsedPage.data;
    const where = {
      status: "APPROVED" as const,
      track: "B2C_RETAIL" as const,
      ...(id ? { id } : {}),
      ...(category && category !== "All"
        ? { category: { contains: category, mode: "insensitive" as const } }
        : {}),
      AND: [
        ...(city
          ? [{
            OR: [
              { city: { contains: city, mode: "insensitive" as const } },
              { district: { contains: city, mode: "insensitive" as const } },
            ],
          }]
          : []),
        ...(search
          ? [{
            OR: [
              { title: { contains: search, mode: "insensitive" as const } },
              { brand: { contains: search, mode: "insensitive" as const } },
              { description: { contains: search, mode: "insensitive" as const } },
              { sellerCompany: { contains: search, mode: "insensitive" as const } },
            ],
          }]
          : []),
      ],
    };
    const products = await prisma.localProduct.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      cursor: cursor && !id ? { id: cursor } : undefined,
      skip: cursor && !id ? 1 : 0,
      take: id ? 1 : limit + 1,
      select: {
        id: true,
        title: true,
        price: true,
        category: true,
        city: true,
        district: true,
        condition: true,
        image: true,
        contact: true,
        isVerified: true,
        description: true,
        sellerCompany: true,
        user: {
          select: {
            name: true,
            email: true,
          },
        },
        company: {
          select: {
            displayName: true,
            legalName: true,
          },
        },
      },
    });
    const { page, pagination } = getPageInfo(products, id ? 1 : limit);
    const listings = page.map((item) => {
      const posterName = item.company?.displayName || item.company?.legalName || item.sellerCompany || item.user?.name || item.user?.email || "Verified Member";
      return {
        id: item.id,
        title: item.title,
        price: item.price,
        category: item.category,
        location: [item.city, item.district].filter(Boolean).join(", "),
        condition: item.condition || "Brand New",
        image: item.image,
        contact: item.contact,
        verifiedSeller: item.isVerified,
        description: item.description || "",
        sellerCompany: posterName,
        postedBy: posterName,
      };
    });
    return NextResponse.json(
      {
        success: true,
        listings,
        pagination: id ? { limit: 1, hasMore: false, nextCursor: null } : pagination,
        source: "DATABASE",
      },
      { headers: getPublicProductCacheHeaders(parsedPage.data) },
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
