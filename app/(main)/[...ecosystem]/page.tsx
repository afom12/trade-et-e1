import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import {
  ArrowLeft,
  Briefcase,
  Coffee,
  Compass,
  Earth,
  Globe,
  Handshake,
  Package,
  Plane,
  ShieldCheck,
  Sparkles,
  Store,
  Tv,
} from "lucide-react";

interface EcosystemPageProps {
  params: Promise<{
    ecosystem: string[];
  }>;
}

const moduleDetails: Record<
  string,
  {
    title: string;
    subtitle: string;
    description: string;
    icon: any;
    color: string;
    badge: string;
    features: string[];
  }
> = {
  "marketplace/africa": {
    title: "Africa Marketplace",
    subtitle: "Pan-African Intra-Continental Trade Gateway",
    description:
      "Connect buyers and suppliers across Africa with AfCFTA compliant trade documentation, multi-currency support, and regional logistics solutions.",
    icon: Earth,
    color: "from-amber-500/10 to-orange-500/10 border-amber-500/30 text-amber-600",
    badge: "Regional Trade Active",
    features: [
      "AfCFTA Tariff & Rules Compliance Check",
      "Regional Multi-Currency Settlement Options",
      "Cross-border Carrier Integrations",
      "Verified Continental Buyer Directory",
    ],
  },
  b2b: {
    title: "B2B Trade Hub",
    subtitle: "Wholesale & Commercial Sourcing Network",
    description:
      "Streamline commercial transactions with bulk RFQ requests, custom quotation negotiation, trade assurance, and verified supplier matchmaking.",
    icon: Handshake,
    color: "from-emerald-500/10 to-teal-500/10 border-emerald-500/30 text-emerald-600",
    badge: "Wholesale Sourcing",
    features: [
      "Direct Supplier RFQ Negotiation",
      "Custom Quantity Pricing Schedules",
      "Letter of Credit & Direct Bank Workflows",
      "Factory & Facility Audit Reports",
    ],
  },
  "import-export": {
    title: "Import & Export Desk",
    subtitle: "Customs & Trade Facilitation Center",
    description:
      "Manage import/export clearance, customs documentation, shipping freight quotes, and port operations in one integrated portal.",
    icon: Package,
    color: "from-blue-500/10 to-cyan-500/10 border-blue-500/30 text-blue-600",
    badge: "Customs & Freight Hub",
    features: [
      "Automated Customs Declaration Templates",
      "Real-time Shipment Tracking",
      "Freight Forwarder Quotations",
      "Duty & Tariff Calculator",
    ],
  },
  expo: {
    title: "TradeExpo Platform",
    subtitle: "Virtual Trade Fairs & Business Exhibitions",
    description:
      "Discover international trade expos, participate in virtual booth walkthroughs, and connect with global trade delegates.",
    icon: Plane,
    color: "from-violet-500/10 to-purple-500/10 border-violet-500/30 text-violet-600",
    badge: "Virtual Exhibition",
    features: [
      "Interactive 3D Vendor Booths",
      "Live B2B Matchmaking Sessions",
      "Digital Product Catalogs & Samples",
      "Conference & Keynote Schedule",
    ],
  },
  shebalandtour: {
    title: "ShebaLand Business Travel",
    subtitle: "Trade Tourism & Delegate Hospitality",
    description:
      "Comprehensive travel, hotel booking, trade visa support, and regional itinerary management for international delegates visiting Ethiopia.",
    icon: Compass,
    color: "from-yellow-500/10 to-amber-500/10 border-yellow-500/30 text-yellow-600",
    badge: "Delegate Services",
    features: [
      "Trade Visa Invitation Letters",
      "Curated Hotel & Expo Transport",
      "Local Business Interpreter Booking",
      "Regional Industrial Park Tours",
    ],
  },
  bunatale: {
    title: "BunaTale Coffee Desk",
    subtitle: "Ethiopian Specialty Coffee Export Portal",
    description:
      "Direct origin trade portal connecting specialty coffee washing stations, cooperatives, and exporters directly with international roasters.",
    icon: Coffee,
    color: "from-stone-500/10 to-amber-900/10 border-stone-500/30 text-amber-800",
    badge: "Origin Coffee Direct",
    features: [
      "Cupping Score & Micro-lot Listings",
      "Direct Origin Traceability (ECX & Direct)",
      "Green Coffee Sample Orders",
      "Export Contract & Container Booking",
    ],
  },
};

export default async function EcosystemCatchAllPage({ params }: EcosystemPageProps) {
  const { ecosystem } = await params;
  const path = ecosystem.join("/");

  const ecosystemModule = moduleDetails[path] || {
    title: path.charAt(0).toUpperCase() + path.slice(1).replace("-", " ") + " Ecosystem Module",
    subtitle: "TradeEthiopia Integrated Platform Feature",
    description:
      "This ecosystem module connects seamlessly with TradeEthiopia's digital trade infrastructure, providing tailored tools and verified supplier services.",
    icon: Globe,
    color: "from-slate-500/10 to-gray-500/10 border-slate-300 text-slate-700",
    badge: "Ecosystem Service",
    features: [
      "Verified Trade Operations Integration",
      "Direct Bank & Multi-Currency Settlements",
      "Supplier & Buyer Guarantee Workflows",
      "Seamless Dashboard Synchronization",
    ],
  };

  const IconComponent = ecosystemModule.icon;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-6 sm:pt-8 pb-20 px-4">
      <div className="max-w-5xl mx-auto space-y-6">
        <Breadcrumbs
          items={[
            { label: "Ecosystem Modules", href: "/" },
            { label: ecosystemModule.title },
          ]}
        />

        <div
          className={`rounded-3xl border bg-gradient-to-br p-6 sm:p-10 shadow-sm ${ecosystemModule.color}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm dark:bg-slate-900">
                <IconComponent className="h-6 w-6" />
              </div>
              <div>
                <span className="inline-block rounded-full bg-white/80 dark:bg-slate-900/80 px-3 py-1 text-xs font-bold tracking-wide">
                  {ecosystemModule.badge}
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
                  {ecosystemModule.title}
                </h1>
              </div>
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-sm transition hover:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
          </div>

          <p className="text-base sm:text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">
            {ecosystemModule.subtitle}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed mb-8">
            {ecosystemModule.description}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {ecosystemModule.features.map((feature, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 rounded-2xl bg-white/70 dark:bg-slate-900/60 p-4 border border-slate-200/50 dark:border-white/10"
              >
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600">
                  <ShieldCheck className="h-4.5 w-4.5" />
                </div>
                <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {feature}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-4 pt-6 border-t border-slate-200/60 dark:border-white/10">
            <Link
              href="/marketplace/local/products"
              className="inline-flex items-center gap-2 rounded-xl bg-[#1a6b3c] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#15572f]"
            >
              <Store className="h-4 w-4" />
              Explore Local Marketplace
            </Link>
            <Link
              href="/global/products"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0c244b] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#152e5a]"
            >
              <Globe className="h-4 w-4" />
              Explore Global Sourcing
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
