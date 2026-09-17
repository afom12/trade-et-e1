import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { revalidateTag } from "next/cache";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-data";

export const dynamic = "force-dynamic";

const defaultSeedShowcases = [
  {
    badge: "FEATURED PROMOTION",
    badgeBg: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    title: "Grow Your Coffee Business with the",
    highlightText: "Right Equipment",
    subtitle: "Invest in high-performance commercial coffee roasters, espresso machines, and industrial grinders from verified global manufacturers.",
    image: "/images/promotions/coffee-roaster-hero.png",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    shortNavTitle: "01. Commercial Coffee Roaster",
    priceTag: "527,000 ETB",
    priceSub: "Including VAT",
    ctaText: "Explore Equipment",
    ctaHref: "/marketplace/b2b/products",
    featuresJson: [
      { icon: "ShieldCheck", label: "Industrial Grade Precision Controls" },
      { icon: "SlidersHorizontal", label: "Custom Batch Profiles & Temperature Curves" },
      { icon: "Zap", label: "Energy Efficient Heavy-Duty Drums" },
      { icon: "Headphones", label: "24/7 Ethiopian Technical Support & Warranty" },
    ],
    specsJson: [
      { icon: "Layers", label: "500g - 50kg", sub: "Batch Capacity" },
      { icon: "Cpu", label: "Smart PID", sub: "Digital Control" },
      { icon: "Clock", label: "3 - 15 Mins", sub: "Roasting Speed" },
      { icon: "PowerIcon", label: "220V / 380V", sub: "Dual Power" },
    ],
    isFeatured: true,
    displayOrder: 1,
  },
  {
    badge: "B2B EXPO 2026",
    badgeBg: "bg-blue-500/20 text-blue-300 border-blue-500/30",
    title: "Ethiopia International Trade Expo &",
    highlightText: "Export Summit",
    subtitle: "Meet 500+ verified exporters, local manufacturers, and international buyers under one roof at the Millennium Hall, Addis Ababa.",
    image: "/images/promotions/trade-expo.png",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    shortNavTitle: "02. Trade Expo Summit",
    priceTag: "FREE REGISTRATION",
    priceSub: "Limited Buyer Passes",
    ctaText: "Register as Visitor",
    ctaHref: "/marketplace/b2b/products",
    featuresJson: [
      { icon: "Globe", label: "500+ Verified Trade Exhibitors" },
      { icon: "Award", label: "B2B Matchmaking Sessions" },
      { icon: "CheckCircle2", label: "Live Escrow & Logistics Clinics" },
      { icon: "TrendingUp", label: "Export Market Insights" },
    ],
    specsJson: [
      { icon: "Globe", label: "50+ Countries", sub: "Global Attendees" },
      { icon: "Award", label: "3 Full Days", sub: "Networking Expo" },
    ],
    isFeatured: true,
    displayOrder: 2,
  },
  {
    badge: "AGRICULTURAL EXPORTS",
    badgeBg: "bg-amber-500/20 text-amber-300 border-amber-500/30",
    title: "Source Direct Ethiopian Spices &",
    highlightText: "Premium Pulses",
    subtitle: "Connect with certified farming cooperatives across Sidama, Oromia, and Amhara regions for bulk export contracts.",
    image: "/images/promotions/market-spices.png",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    shortNavTitle: "03. Spices & Agricultural Produce",
    priceTag: "WHOLESALE DIRECT",
    priceSub: "MOQ: 1 Container",
    ctaText: "Request Wholesale Quotes",
    ctaHref: "/marketplace/b2b/products",
    featuresJson: [
      { icon: "ShieldCheck", label: "Direct Organic Farm Sourcing" },
      { icon: "BookOpen", label: "Export Quality Phytosanitary Certificates" },
    ],
    specsJson: [
      { icon: "Layers", label: "Grade A1", sub: "Export Standard" },
      { icon: "Clock", label: "Fast Loading", sub: "Djibouti Port" },
    ],
    isFeatured: true,
    displayOrder: 3,
  },
];

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let promotions = await prisma.promotionalShowcase.findMany({
      orderBy: { displayOrder: "asc" },
    });

    if (promotions.length === 0) {
      // Seed default showcases into DB
      for (const item of defaultSeedShowcases) {
        await prisma.promotionalShowcase.create({
          data: {
            ...item,
            featuresJson: item.featuresJson as any,
            specsJson: item.specsJson as any,
          },
        });
      }

      promotions = await prisma.promotionalShowcase.findMany({
        orderBy: { displayOrder: "asc" },
      });
    }

    return NextResponse.json({ success: true, promotions }, { status: 200 });
  } catch (error) {
    console.error("Error fetching admin promotional showcases:", error);
    return NextResponse.json({ error: "Failed to fetch promotions" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      badge,
      badgeBg,
      title,
      highlightText,
      subtitle,
      image,
      videoUrl,
      shortNavTitle,
      priceTag,
      priceSub,
      ctaText,
      ctaHref,
      features,
      specs,
      isFeatured,
      displayOrder,
    } = body;

    if (!title || !image || !videoUrl) {
      return NextResponse.json({ error: "Title, image, and videoUrl are required." }, { status: 400 });
    }

    const created = await prisma.promotionalShowcase.create({
      data: {
        badge: badge || "FEATURED PROMOTION",
        badgeBg: badgeBg || "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
        title,
        highlightText: highlightText || "",
        subtitle: subtitle || "",
        image,
        videoUrl,
        shortNavTitle: shortNavTitle || title.slice(0, 20),
        priceTag: priceTag || null,
        priceSub: priceSub || null,
        ctaText: ctaText || "Explore Catalog",
        ctaHref: ctaHref || "/marketplace/b2b",
        featuresJson: features || [],
        specsJson: specs || [],
        isFeatured: isFeatured ?? true,
        displayOrder: typeof displayOrder === "number" ? displayOrder : 0,
      },
    });

    revalidateTag(HOMEPAGE_CACHE_TAGS.promotions, "max");

    return NextResponse.json({ success: true, promotion: created }, { status: 201 });
  } catch (error) {
    console.error("Error creating promotional showcase:", error);
    return NextResponse.json({ error: "Failed to create promotion" }, { status: 500 });
  }
}
