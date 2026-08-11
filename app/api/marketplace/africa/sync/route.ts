import { NextResponse } from "next/server";
import { execSync } from "child_process";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import {
  getPageInfo,
  getPublicProductCacheHeaders,
  parseProductPageQuery,
} from "@/lib/validation/product-query";
import { parsePriceAmount } from "@/lib/parse-price-amount";

const syncQuerySchema = z.object({
  category: z.string().trim().max(100).optional(),
  q: z.string().trim().max(200).optional(),
});

const categories = {
  Agriculture: [
    "https://marketplace.anka.africa/en/categories/food-1"
  ],
  Textile: [
    "https://marketplace.anka.africa/en/categories/women-clothing",
    "https://marketplace.anka.africa/en/categories/accessories",
    "https://marketplace.anka.africa/en/categories/jewelry"
  ],
  Building: [
    "https://marketplace.anka.africa/en/categories/decoration"
  ]
};

const countriesList = [
  { name: "Nigeria", code: "ng", flag: "🇳🇬" },
  { name: "Kenya", code: "ke", flag: "🇰🇪" },
  { name: "Ghana", code: "gh", flag: "🇬🇭" },
  { name: "Egypt", code: "eg", flag: "🇪🇬" },
  { name: "South Africa", code: "za", flag: "🇿🇦" },
  { name: "Uganda", code: "ug", flag: "🇺🇬" }
];

async function fetchHtml(url: string): Promise<string> {
  const userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
  const cmd = `curl.exe -s -L -H "User-Agent: ${userAgent}" "${url}"`;
  const html = execSync(cmd, { encoding: "utf-8", maxBuffer: 10 * 1024 * 1024 });
  return html;
}

function parseListings(html: string, categoryKey: string) {
  const listings: any[] = [];
  const blocks = html.split('class="plp-card product-card-item"');
  
  for (let i = 1; i < blocks.length; i++) {
    const cardHtml = blocks[i];
    
    // Extract productUrl
    const urlMatch = /data-url="([^"]+)"/.exec(cardHtml);
    const productUrl = urlMatch ? urlMatch[1] : "";
    
    // Extract Image URL
    const imgMatch = /class="plp-card__img"[^>]*src="([^"]+)"/.exec(cardHtml);
    const webpMatch = /srcset="([^"]+\.webp)"/.exec(cardHtml);
    const image = webpMatch ? webpMatch[1] : (imgMatch ? imgMatch[1] : "");
    
    // Extract Title
    const titleMatch = /class="plp-card__name"[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/.exec(cardHtml);
    const title = titleMatch ? titleMatch[1].replace(/<[^>]*>/g, '').trim() : "";
    
    // Extract Seller / Brand
    const sellerMatch = /class="plp-card__seller"[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/.exec(cardHtml);
    const seller = sellerMatch ? sellerMatch[1].replace(/<[^>]*>/g, '').trim() : "African Artisan";
    
    // Extract Price
    const priceMatch = /class="plp-card__price-current"[^>]*>([\s\S]*?)<\/span>/.exec(cardHtml);
    const price = priceMatch ? priceMatch[1].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim() : "ETB 1,200";

    const cleanTitle = title.replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"');
    const cleanSeller = seller.replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"');

    if (cleanTitle && image) {
      listings.push({
        title: cleanTitle,
        price,
        image,
        seller: cleanSeller,
        productUrl,
        category: categoryKey
      });
    }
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
      return NextResponse.json({ success: false, error: "Invalid sync query" }, { status: 400 });
    }
    const requestedCategory = parsedQuery.data.category;
    const requestedQuery = parsedQuery.data.q?.toLowerCase();

    // Map targets
    const targetTasks: Array<{ category: string; url: string }> = [];

    if (requestedCategory && requestedCategory !== "All") {
      const urls = categories[requestedCategory as keyof typeof categories] || [];
      urls.forEach((url) => {
        targetTasks.push({ category: requestedCategory, url });
      });
    } else if (requestedQuery) {
      // Dynamic search query path on Anka
      targetTasks.push({
        category: "Agriculture",
        url: `https://marketplace.anka.africa/en/categories?search=${encodeURIComponent(requestedQuery)}`
      });
    } else {
      // Scrape default food category on general sync
      categories.Agriculture.forEach((url) => {
        targetTasks.push({ category: "Agriculture", url });
      });
    }

    const existingListings = await prisma.africaProduct.findMany({
      select: { title: true, legacyId: true },
    });
    const processedTitles = new Set(existingListings.map((item) => item.title));
    let idCounter = existingListings.length + 1;
    const newListings: Array<{
      legacyId: string;
      title: string;
      price: string;
      priceAmount: number | null;
      category: string;
      country: string;
      countryCode: string;
      flag: string;
      image: string;
      seller: string;
      productUrl: string;
      moq: string;
      description: string;
    }> = [];
    
    for (const task of targetTasks) {
      try {
        const html = await fetchHtml(task.url);
        const parsed = parseListings(html, task.category);
        
        parsed.forEach((item) => {
          if (!processedTitles.has(item.title)) {
            processedTitles.add(item.title);
            // Distribute listings evenly across target African countries
            const countryObj = countriesList[idCounter % countriesList.length];
            
            newListings.push({
              legacyId: `anka-real-${idCounter++}`,
              title: item.title,
              price: item.price,
              priceAmount: parsePriceAmount(item.price),
              category: item.category,
              country: countryObj.name,
              countryCode: countryObj.code,
              flag: countryObj.flag,
              image: item.image,
              seller: item.seller,
              productUrl: item.productUrl,
              moq: `${5 + (idCounter % 20)} units`,
              description: `Premium quality ${item.title} sourced directly from ${countryObj.name}. Produced by ${item.seller} following authentic methods.`
            });
          }
        });
        
        await new Promise((r) => setTimeout(r, 400));
      } catch (err: any) {
        console.error(`Error scraping Anka URL ${task.url}:`, err.message);
      }
    }
    
    const result = await prisma.africaProduct.createMany({
      data: newListings,
      skipDuplicates: true,
    });
    
    return NextResponse.json({
      success: true,
      newItemsScraped: result.count,
      totalItems: existingListings.length + result.count,
      source: "DATABASE",
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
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

export async function GET(request: Request) {
  try {
    const parsedPage = parseProductPageQuery(new URL(request.url).searchParams);
    if (!parsedPage.success) {
      return NextResponse.json(
        { success: false, error: "Invalid product query", details: parsedPage.error.flatten() },
        { status: 400 },
      );
    }
    const { id, cursor, limit, search, category, country } = parsedPage.data;

    // Check count and seed baseline items if table is empty
    const totalCount = await prisma.africaProduct.count();
    if (totalCount === 0) {
      try {
        await prisma.africaProduct.createMany({
          data: DEFAULT_AFRICA_BASELINE,
          skipDuplicates: true,
        });
      } catch (seedErr) {
        console.error("Auto-seeding default Africa products failed:", seedErr);
      }
    }

    const products = await prisma.africaProduct.findMany({
      where: {
        status: "APPROVED",
        ...(id ? { id } : {}),
        ...(category && category !== "All"
          ? { category: { contains: category, mode: "insensitive" } }
          : {}),
        ...(country && country !== "all"
          ? {
              OR: [
                { country: { contains: country, mode: "insensitive" } },
                { countryCode: { equals: country.toLowerCase(), mode: "insensitive" } },
              ],
            }
          : {}),
        ...(search
          ? {
              OR: [
                { title: { contains: search, mode: "insensitive" } },
                { seller: { contains: search, mode: "insensitive" } },
                { description: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      cursor: cursor && !id ? { id: cursor } : undefined,
      skip: cursor && !id ? 1 : 0,
      take: id ? 1 : limit + 1,
      select: {
        id: true,
        legacyId: true,
        title: true,
        price: true,
        category: true,
        country: true,
        countryCode: true,
        flag: true,
        image: true,
        seller: true,
        productUrl: true,
        moq: true,
        description: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    const { page, pagination } = getPageInfo(products, id ? 1 : limit);
    const listings = page.map(({ legacyId, ...item }) => ({
      ...item,
      id: item.id,
      sourceId: legacyId,
    }));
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
