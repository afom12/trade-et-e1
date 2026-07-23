import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

const OFFICIAL_PACKAGES = [
  {
    slug: "b2b-package-1",
    name: "TradeEthiopia B2B Package 1",
    description: "Empowering Ethiopian Businesses to Connect, Trade & Grow.",
    price: 15900,
    currency: "ETB",
    durationDays: 365,
    maxRequests: 12,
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

export async function GET() {
  try {
    // Seed/upsert official packages
    for (const pkg of OFFICIAL_PACKAGES) {
      await prisma.servicePackage.upsert({
        where: { slug: pkg.slug },
        update: {
          name: pkg.name,
          description: pkg.description,
          price: pkg.price,
          currency: pkg.currency,
          durationDays: pkg.durationDays,
          maxRequests: pkg.maxRequests,
          features: pkg.features,
          isPopular: pkg.isPopular,
          isActive: pkg.isActive,
        },
        create: {
          slug: pkg.slug,
          name: pkg.name,
          description: pkg.description,
          price: pkg.price,
          currency: pkg.currency,
          durationDays: pkg.durationDays,
          maxRequests: pkg.maxRequests,
          features: pkg.features,
          isPopular: pkg.isPopular,
          isActive: pkg.isActive,
        },
      });
    }

    const packages = await prisma.servicePackage.findMany({
      where: { isActive: true },
      orderBy: { price: "asc" },
    });

    const requestHeaders = await headers();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    let currentSubscription = null;
    if (session?.user?.id) {
      currentSubscription = await prisma.userSubscription.findFirst({
        where: {
          userId: session.user.id,
          status: "ACTIVE",
          endDate: { gte: new Date() },
        },
        include: {
          package: true,
        },
      });
    }

    return NextResponse.json({
      packages,
      currentSubscription,
    });
  } catch (error: unknown) {
    console.error("Fetch packages error:", error);
    return NextResponse.json({ error: "Failed to load packages." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const requestHeaders = await headers();
    const session = await auth.api.getSession({
      headers: requestHeaders,
    });

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Authentication required to subscribe to a package." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const { packageId, packageSlug } = body || {};

    const targetPackage = await prisma.servicePackage.findFirst({
      where: {
        OR: [
          ...(packageId ? [{ id: packageId }] : []),
          ...(packageSlug ? [{ slug: packageSlug }] : []),
        ],
        isActive: true,
      },
    });

    if (!targetPackage) {
      return NextResponse.json({ error: "Selected package not found." }, { status: 404 });
    }

    const now = new Date();
    const endDate = new Date(now.getTime() + targetPackage.durationDays * 24 * 60 * 60 * 1000);

    const subscription = await prisma.$transaction(async (tx) => {
      // Deactivate older active subscriptions
      await tx.userSubscription.updateMany({
        where: { userId: session.user.id, status: "ACTIVE" },
        data: { status: "EXPIRED" },
      });

      return tx.userSubscription.create({
        data: {
          userId: session.user.id,
          packageId: targetPackage.id,
          status: "ACTIVE",
          startDate: now,
          endDate: endDate,
          requestsRemaining: targetPackage.maxRequests,
        },
        include: {
          package: true,
        },
      });
    });

    return NextResponse.json({
      success: true,
      message: `Successfully subscribed to ${targetPackage.name}!`,
      subscription,
    });
  } catch (error: unknown) {
    console.error("Package subscription error:", error);
    return NextResponse.json({ error: "Failed to process package subscription." }, { status: 500 });
  }
}
