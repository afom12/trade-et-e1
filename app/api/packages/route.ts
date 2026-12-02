import { getServerExchangeRate } from "@/lib/exchange-rate";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import {
  convertEtbToUsd,
  convertUsdToEtb,
  formatCurrency,
  detectUserCurrencyFromHeaders,
} from "@/lib/currency-formatting";

const OFFICIAL_PACKAGES = [
  {
    slug: "b2b-package-1",
    name: "TradeEthiopia B2B Package 1",
    description: "Empowering Ethiopian Businesses to Connect, Trade & Grow.",
    price: 15900,
    currency: "ETB",
    durationDays: 365,
    maxRequests: 12,
    track: "INTERNATIONAL_B2B" as const,
    audience: "SELLER" as const,
    isPopular: false,
    isActive: true,
    features: {
      summary: [
        "1 Local or International Expo (up to 50% discount)",
        "12 Verified Buyer Leads (1 per month)",
        "Unlimited Matchmaking Requests",
        "1-Year Premium Directory Listing",
      ],
      whatsIncluded: [
        "1 Local or International Expo Participation (up to 50% discount)",
        "12 Verified Buyer Leads (One Per Month)",
        "Unlimited Matchmaking Requests (priority access)",
        "1-Year Premium Business Directory Listing",
        "3-Month Product Promotion (up to 5 products) on homepage and social channels (100,000+ reach)",
      ],
      whoItsFor: [
        "Farmers' Cooperatives",
        "Small & Medium Manufacturers",
        "Business Service Providers",
        "Local Distributors & Retailers",
        "Early Exporters & Importers",
        "Handmade & E-commerce Sellers",
      ],
      requirements: [
        "Registered and licensed business",
        "Advance payment",
        "Provide product images, description, and business contacts",
      ],
    },
  },
  {
    slug: "b2b-package-2",
    name: "TradeEthiopia B2B Package 2",
    description: "For Growth-Focused SMEs, Cooperatives, and Service Providers.",
    price: 26000,
    currency: "ETB",
    durationDays: 365,
    maxRequests: 35,
    track: "INTERNATIONAL_B2B" as const,
    audience: "SELLER" as const,
    isPopular: false,
    isActive: true,
    features: {
      summary: [
        "1 Physical Expo Participation (Local or Int'l)",
        "12 Verified Buyer Leads (1 per month)",
        "35 Buyer Direct Access Privileges",
        "1 Physical B2B Matchmaking Event Invitation",
      ],
      whatsIncluded: [
        "1 Physical Expo Participation (Local or International)",
        "12 Verified Buyer Leads (1 per month)",
        "35 Buyer Direct Access Privileges",
        "3-Month Product/Service Promotion (homepage + social)",
        "12-Month Business Directory Listing",
        "1 Physical B2B Matchmaking Event Invitation",
      ],
      whoItsFor: [
        "Cooperatives & Farmers Unions",
        "Growing SMEs",
        "Service Providers (logistics, packaging, finance, design, digital marketing)",
        "Retailers & Distributors",
        "Export-Ready Businesses",
      ],
      requirements: [
        "Registered & licensed business",
        "Full payment upfront",
        "Half-day onboarding training",
        "High-quality product images and descriptions",
        "Business contact details & active social media",
        "Dedicated sales/contact person",
      ],
    },
  },
  {
    slug: "b2b-package-3",
    name: "TradeEthiopia B2B Package 3",
    description: "For Growth-Driven SMEs, Exporters & Service Providers.",
    price: 45000,
    currency: "ETB",
    durationDays: 365,
    maxRequests: 45,
    track: "INTERNATIONAL_B2B" as const,
    audience: "SELLER" as const,
    isPopular: true,
    isActive: true,
    features: {
      summary: [
        "1 Physical Expo Participation",
        "15 Verified Buyer Leads & 45 Direct Access",
        "1-Page Landing Page Website",
        "Professional Logo & Profile Design",
      ],
      whatsIncluded: [
        "1 Physical Expo Participation (Local or International)",
        "15 Verified Buyer Leads",
        "45 Buyer Direct Access",
        "3-Month Product/Service Promotion (5 items, homepage + social)",
        "1-Year Premium Directory Listing",
        "1 Physical B2B Matchmaking Event",
        "Basic Business Consultation (1 session)",
      ],
      brandingTools: [
        "Landing Page Website (1-page)",
        "Professional Logo Design",
        "Business Profile Development (PDF + Web)",
      ],
      whoItsFor: [
        "SMEs ready to expand regionally",
        "Exporters seeking credibility & visibility",
        "Business service providers building reputation",
        "Cooperatives moving beyond local markets",
        "E-commerce brands scaling B2B",
      ],
      requirements: [
        "Registered & licensed business",
        "Advance payment",
        "Half-day onboarding training",
        "Provide product images, descriptions, business profile",
        "Dedicated staff contact",
      ],
    },
  },
  {
    slug: "b2b-package-4",
    name: "TradeEthiopia B2B Package 4",
    description: "For High-Potential Businesses Seeking Buyers, Visibility & Strategic Support.",
    price: 102000,
    currency: "ETB",
    durationDays: 365,
    maxRequests: 65,
    track: "INTERNATIONAL_B2B" as const,
    audience: "SELLER" as const,
    isPopular: true,
    isActive: true,
    features: {
      summary: [
        "1 Physical Expo Participation",
        "20 Verified Buyer Leads & 45 Direct Access",
        "Full Branding & Video Marketing Pack",
        "Coffee Cupping & Grading (3x/year)",
      ],
      whatsIncluded: [
        "1 Physical Expo Participation (Local or International)",
        "20 Verified Buyer Leads",
        "45 Buyer Direct Access",
        "3-Month Product/Service Promotion (5 items)",
        "1-Year Premium Business Directory Listing",
        "1 Physical B2B Matchmaking Event",
        "Basic Business Consultation (1 session)",
      ],
      brandingTools: [
        "Landing Page Website",
        "Professional Logo Design",
        "Business Profile (PDF & online)",
        "Advert in TradeEthiopia's B2B Online Magazine",
        "Short Promotional Video",
        "Marketing Material Design Pack",
        "Email Marketing Setup",
      ],
      bonusSupport: [
        "Coffee Cupping & Grading (3x/year)",
        "2 Free Business Trainings",
      ],
      whoItsFor: [
        "Cooperatives & unions preparing for exports",
        "Agri-processors and manufacturers",
        "High-growth SMEs needing leads + branding",
        "Coffee exporters & associations",
        "Service providers needing visibility & tools",
      ],
      requirements: [
        "Legally registered business",
        "One-time advance payment",
        "Half-day onboarding",
        "Submit business profile, logo, product images",
        "Designate a staff contact person",
      ],
    },
  },
  {
    slug: "b2b-package-5",
    name: "TradeEthiopia B2B Package 5",
    description: "For Established Businesses & Exporters Ready for Full B2B Acceleration.",
    price: 210000,
    currency: "ETB",
    durationDays: 365,
    maxRequests: 100,
    track: "INTERNATIONAL_B2B" as const,
    audience: "SELLER" as const,
    isPopular: false,
    isActive: true,
    features: {
      summary: [
        "1 Physical Expo Participation",
        "20 Verified Buyer Leads & 40 Direct Access",
        "Full Business Website (5+ Pages)",
        "Coffee Cupping & Grading (3x/year)",
      ],
      whatsIncluded: [
        "1 Physical Expo Participation (Local or International)",
        "20 Verified Buyer Leads",
        "40 Buyer Direct Access",
        "3-Month Product/Service Promotion (5 items, homepage + social)",
        "1-Year Premium Business Directory Listing",
        "1 Physical B2B Matchmaking Event",
        "Basic Business Consultation (1 session)",
      ],
      brandingTools: [
        "Full Business Website (5+ pages)",
        "Professional Logo Design",
        "Business Profile Development",
        "Short Promotional Video",
        "Email Marketing Setup",
        "Advert in B2B Online Magazine",
        "Marketing Material Design Pack",
      ],
      bonusSupport: [
        "Coffee Cupping & Grading (3x/year)",
        "1 Free Business Training",
      ],
      whoItsFor: [
        "Established exporters",
        "Large cooperatives & unions",
        "Agri-processing & manufacturing companies",
        "Consulting, logistics, and packaging firms",
      ],
      requirements: [
        "Registered & licensed business",
        "Full payment upfront required",
        "Half-day onboarding",
        "Designate staff contact",
      ],
    },
  },
];

const LOCAL_B2B_PACKAGES = [
  {
    slug: "local-b2b-package-1",
    name: "Local Wholesale Starter",
    description: "Get discovered by domestic Ethiopian bulk buyers.",
    price: 4500,
    currency: "ETB",
    durationDays: 365,
    maxRequests: 15,
    track: "LOCAL_B2B" as const,
    audience: "SELLER" as const,
    isPopular: false,
    isActive: true,
    features: {
      summary: [
        "15 Verified Local Buyer Leads (1-2 per month)",
        "Directory Listing on Local B2B Marketplace",
        "Priority Search Placement",
      ],
      whatsIncluded: [
        "15 Verified Domestic Buyer Leads",
        "1-Year Local Directory Listing",
        "Priority Search Placement Within District",
      ],
      whoItsFor: [
        "Local Wholesalers & Distributors",
        "District Cooperatives",
        "Bulk Grain & Produce Traders",
      ],
      requirements: [
        "Registered and licensed business",
        "Provide product images and business contacts",
      ],
    },
  },
  {
    slug: "local-b2b-package-2",
    name: "Local Wholesale Growth",
    description: "For domestic distributors scaling across regions.",
    price: 9000,
    currency: "ETB",
    durationDays: 365,
    maxRequests: 35,
    track: "LOCAL_B2B" as const,
    audience: "SELLER" as const,
    isPopular: true,
    isActive: true,
    features: {
      summary: [
        "35 Verified Local Buyer Leads",
        "Featured Placement Across Regions",
        "Bulk Order Direct Contact Access",
      ],
      whatsIncluded: [
        "35 Verified Domestic Buyer Leads",
        "Featured Placement Across All Regions",
        "Direct Contact Access for Bulk Orders",
        "1-Year Premium Directory Listing",
      ],
      whoItsFor: [
        "Regional Distributors",
        "Growing Domestic Manufacturers",
        "Multi-District Wholesalers",
      ],
      requirements: [
        "Registered & licensed business",
        "High-quality product images and descriptions",
      ],
    },
  },
  {
    slug: "local-b2b-package-3",
    name: "Local Wholesale Pro",
    description: "For established domestic wholesale operations.",
    price: 16000,
    currency: "ETB",
    durationDays: 365,
    maxRequests: 60,
    track: "LOCAL_B2B" as const,
    audience: "SELLER" as const,
    isPopular: false,
    isActive: true,
    features: {
      summary: [
        "60 Verified Local Buyer Leads",
        "Top Featured Placement Nationwide",
        "Dedicated Sourcing Desk Support",
      ],
      whatsIncluded: [
        "60 Verified Domestic Buyer Leads",
        "Top Featured Placement Nationwide",
        "Dedicated Sourcing Desk Support",
        "1-Year Premium Directory Listing",
      ],
      whoItsFor: [
        "Established Wholesale Traders",
        "Large Cooperatives & Unions",
        "Bulk Factory Goods Suppliers",
      ],
      requirements: [
        "Registered & licensed business",
        "Designate a staff contact person",
      ],
    },
  },
];

async function seedPackages() {
  for (const pkg of [...OFFICIAL_PACKAGES, ...LOCAL_B2B_PACKAGES]) {
    const buyerSelfServeUnlock = false;
    const buyerFeatureAccess = false;
    const sellerFeatureAccess = pkg.audience === "SELLER";

    await prisma.servicePackage.upsert({
      where: { slug: pkg.slug },
      update: {
        buyerSelfServeUnlock,
        buyerCanPostRequests: buyerFeatureAccess,
        buyerCanSaveProducts: buyerFeatureAccess,
        buyerCanViewSupplierProfiles: buyerFeatureAccess,
        buyerCanUnlockSupplierContacts: buyerFeatureAccess,
        buyerCanMessageSuppliers: buyerFeatureAccess,
        sellerCanPostProducts: sellerFeatureAccess,
        sellerCanMessage: sellerFeatureAccess,
        sellerCanViewProfiles: sellerFeatureAccess,
        sellerCanReceiveInquiries: sellerFeatureAccess,
        sellerCanRespondDemands: sellerFeatureAccess,
        companyProfileVisibility: sellerFeatureAccess,
        name: pkg.name,
        description: pkg.description,
        price: pkg.price,
        currency: pkg.currency,
        durationDays: pkg.durationDays,
        maxRequests: pkg.maxRequests,
        features: pkg.features,
        track: pkg.track,
        audience: pkg.audience,
        isPopular: pkg.isPopular,
        isActive: pkg.isActive,
      },
      create: {
        buyerSelfServeUnlock,
        buyerCanPostRequests: buyerFeatureAccess,
        buyerCanSaveProducts: buyerFeatureAccess,
        buyerCanViewSupplierProfiles: buyerFeatureAccess,
        buyerCanUnlockSupplierContacts: buyerFeatureAccess,
        buyerCanMessageSuppliers: buyerFeatureAccess,
        sellerCanPostProducts: sellerFeatureAccess,
        sellerCanMessage: sellerFeatureAccess,
        sellerCanViewProfiles: sellerFeatureAccess,
        sellerCanReceiveInquiries: sellerFeatureAccess,
        sellerCanRespondDemands: sellerFeatureAccess,
        companyProfileVisibility: sellerFeatureAccess,
        slug: pkg.slug,
        name: pkg.name,
        description: pkg.description,
        price: pkg.price,
        currency: pkg.currency,
        durationDays: pkg.durationDays,
        maxRequests: pkg.maxRequests,
        features: pkg.features,
        track: pkg.track,
        audience: pkg.audience,
        isPopular: pkg.isPopular,
        isActive: pkg.isActive,
      },
    });
  }
}

// Package rows are effectively static reference data seeded once — re-running
// the existence check on every request to this frequently-hit endpoint is
// wasted latency. Cached per server process; a cold start (or a process that
// happens to see an empty table) simply re-checks once.
let packagesConfirmedSeeded = false;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const track = searchParams.get("track");
    const validTrack = track === "INTERNATIONAL_B2B" || track === "LOCAL_B2B" ? track : undefined;

    // Auto-seed initial catalog if table is empty (checked once per process).
    if (!packagesConfirmedSeeded) {
      const totalCount = await prisma.servicePackage.count();
      if (totalCount === 0) {
        try {
          await seedPackages();
        } catch (seedErr) {
          console.error("Auto-seeding initial service packages failed:", seedErr);
        }
      }
      packagesConfirmedSeeded = true;
    }

    const requestHeaders = await headers();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    // hasBuyerWorkspace mirrors the same signal used to route /mydashboard
    // (app/(userDashboard)/mydashboard/page.tsx): whether the account has
    // actually been assigned the BUYER role — not merely "is signed in".
    // Treating every signed-in user as a buyer forced anyone without a
    // company (including someone browsing Seller packages before
    // registering one) onto the Buyer catalog regardless of what audience
    // they explicitly asked for.
    let hasBuyerWorkspace = false;
    let hasSellerWorkspace = false;
    if (session?.user?.id) {
      const [buyerRole, sellerMembership] = await Promise.all([
        prisma.userRole.findFirst({
          where: { userId: session.user.id, role: { code: "BUYER" } },
          select: { userId: true },
        }),
        prisma.companyMember.findFirst({
          where: { userId: session.user.id, status: "ACTIVE" },
          select: { companyId: true },
        }),
      ]);
      hasBuyerWorkspace = Boolean(buyerRole);
      hasSellerWorkspace = Boolean(sellerMembership);
    }

    // Buyer features are free. The commercial catalog now contains seller
    // packages only, including when an old buyer-package URL is opened.
    const resolvedAudience = "SELLER" as const;

    const packages = await prisma.servicePackage.findMany({
      where: {
        isActive: true,
        ...(validTrack ? { track: validTrack } : {}),
        audience: resolvedAudience,
      },
      orderBy: { price: "asc" },
    });

    const currentSubscription = null;

    const exchangeRate = await getServerExchangeRate();
    const detectedCurrency = detectUserCurrencyFromHeaders(requestHeaders);

    const formattedPackages = packages.map((pkg) => {
      const numPrice = Number(pkg.price);
      const isUSD = pkg.currency?.toUpperCase() === "USD";
      const priceETB = isUSD ? convertUsdToEtb(numPrice, exchangeRate) : numPrice;
      const priceUSD = isUSD ? numPrice : convertEtbToUsd(numPrice, exchangeRate);

      return {
        ...pkg,
        priceETB,
        priceUSD,
        exchangeRate,
        formattedETB: formatCurrency(priceETB, "ETB"),
        formattedUSD: formatCurrency(priceUSD, "USD"),
      };
    });

    return NextResponse.json({
      packages: formattedPackages,
      currentSubscription,
      catalogContext: {
        audience: resolvedAudience,
        track: validTrack ?? null,
        hasBuyerWorkspace,
        hasSellerWorkspace,
        exchangeRate,
        detectedCurrency,
      },
    });
  } catch (error: unknown) {
    console.error("Fetch packages error:", error);
    return NextResponse.json({ error: "Failed to load packages." }, { status: 500 });
  }
}

// Direct self-service subscription activation has been retired: packages are
// activated only via the sales-assisted approval flow (see
// app/api/company/packages/request/route.ts + app/api/admin/subscriptions/route.ts).
export async function POST() {
  return NextResponse.json(
    { error: "Direct package subscription is disabled. Request a package from your company dashboard instead." },
    { status: 410 }
  );
}
