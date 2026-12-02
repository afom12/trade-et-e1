import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const revalidate = 300;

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
    let showcases = await prisma.promotionalShowcase.findMany({
      where: { isFeatured: true },
      orderBy: { displayOrder: "asc" },
    });

    if (showcases.length === 0) {
      for (const item of defaultSeedShowcases) {
        await prisma.promotionalShowcase.create({
          data: {
            ...item,
            featuresJson: item.featuresJson as any,
            specsJson: item.specsJson as any,
          },
        });
      }

      showcases = await prisma.promotionalShowcase.findMany({
        where: { isFeatured: true },
        orderBy: { displayOrder: "asc" },
      });
    }

    return NextResponse.json(
      { success: true, promotions: showcases },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900",
        },
      },
    );
  } catch (error) {
    console.error("Error fetching public promotional showcases:", error);
    return NextResponse.json({ success: true, promotions: [] }, { status: 200 });
  }
}
