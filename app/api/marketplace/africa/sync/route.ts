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
    let targetTasks: Array<{ category: string; url: string }> = [];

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
    const products = await prisma.africaProduct.findMany({
      where: {
        status: "APPROVED",
        ...(id ? { id } : {}),
        ...(category && category !== "All"
          ? { category: { contains: category, mode: "insensitive" } }
          : {}),
        ...(country ? { country: { contains: country, mode: "insensitive" } } : {}),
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
