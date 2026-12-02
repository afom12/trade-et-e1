import { Metadata } from "next";
import Link from "next/link";
import {
  Building2,
  ShieldCheck,
  CheckCircle2,
  Globe,
  ArrowRight,
  Sparkles,
  Search,
  Filter,
  Package,
  Award,
  Users,
  MapPin,
} from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";

export const metadata: Metadata = {
  title: "Verified Exporters & Suppliers Directory | TradeEthiopia",
  description:
    "Browse verified Ethiopian manufacturers, agricultural exporters, and African industrial suppliers with authenticated credentials.",
};

const supplierTiers = [
  {
    title: "Gold Verified Manufacturer",
    badge: "Gold Tier",
    badgeColor: "bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700",
    description: "Audited production facilities with verified annual export capacity, ISO/ESA certifications, and on-site factory verification.",
    icon: Award,
    link: "/marketplace/b2b?filter=gold",
  },
  {
    title: "Verified Commercial Exporter",
    badge: "Verified Exporter",
    badgeColor: "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700",
    description: "Licensed export enterprises with verified commercial registration, TIN validation, and active customs clearing standing.",
    icon: ShieldCheck,
    link: "/marketplace/b2b?filter=verified",
  },
  {
    title: "Pan-African Sourcing Supplier",
    badge: "AfCFTA Partner",
    badgeColor: "bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 border-blue-300 dark:border-blue-700",
    description: "Regional suppliers across Nigeria, Kenya, Ghana, South Africa, and Egypt compliant with intra-African trade rules.",
    icon: Globe,
    link: "/marketplace/africa/products",
  },
];

const featuredSectors = [
  { name: "Coffee & Agricultural Commodities", count: "Exporters", href: "/marketplace/b2b?category=Agriculture", icon: "🌱" },
  { name: "Textile, Garments & Apparel", count: "Factories", href: "/marketplace/b2b?category=Textiles", icon: "🧵" },
  { name: "Building & Construction Materials", count: "Suppliers", href: "/marketplace/b2b?category=Building", icon: "🏗️" },
  { name: "Livestock, Meat & Leather", count: "Processors", href: "/marketplace/b2b?category=Leather", icon: "🥩" },
  { name: "Spices, Pulses & Oilseeds", count: "Exporters", href: "/marketplace/b2b?category=Oilseeds", icon: "🌾" },
  { name: "Machinery & Heavy Equipment", count: "Dealers", href: "/marketplace/africa/products?category=Machinery", icon: "🚜" },
];

export default function SuppliersDirectoryPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-6 sm:pt-8 pb-24 text-slate-900 dark:text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Breadcrumb Navigation */}
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Verified Exporters & Suppliers" },
          ]}
        />

        {/* Hero Section */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br from-white via-slate-50/80 to-emerald-50/40 dark:from-slate-900 dark:via-slate-900/90 dark:to-emerald-950/20 p-8 sm:p-12 shadow-xl shadow-slate-200/50 dark:shadow-none">
          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/80 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 text-xs font-semibold border border-emerald-300/60 dark:border-emerald-700/50 backdrop-blur-sm">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Verified Merchant Network
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Verified Suppliers & Exporters
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl font-normal">
              Connect directly with authenticated Ethiopian manufacturers, registered export houses, and verified suppliers across Africa. Request proforma quotations and negotiate container consignments with confidence.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-3">
              <Link
                href="/marketplace/b2b/products"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md active:scale-95"
              >
                <Search className="w-4 h-4" />
                Browse Wholesale Directory
              </Link>
              <Link
                href="/suppliers?sell=1&sell_market=international_b2b"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all shadow-sm"
              >
                <Building2 className="w-4 h-4 text-emerald-500" />
                Register as a Verified Supplier
              </Link>
            </div>
          </div>

          <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-12 opacity-5 pointer-events-none hidden lg:block">
            <Building2 className="w-96 h-96 text-slate-900 dark:text-white" />
          </div>
        </div>

        {/* Verification Tiers */}
        <div className="space-y-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Supplier Accreditation Tiers
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Every merchant is audited according to standardized verification criteria.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {supplierTiers.map((tier, idx) => {
              const Icon = tier.icon;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4 flex flex-col justify-between hover:border-emerald-300/60 dark:hover:border-emerald-800/60 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${tier.badgeColor}`}>
                        {tier.badge}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {tier.title}
                    </h3>

                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {tier.description}
                    </p>
                  </div>

                  <Link
                    href={tier.link}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 pt-2"
                  >
                    <span>Explore Suppliers</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sourcing Sectors Grid */}
        <div className="space-y-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Sourcing by Industry Sector
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Browse top verified suppliers across key Ethiopian and African export sectors.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredSectors.map((sector, idx) => (
              <Link
                key={idx}
                href={sector.href}
                className="group rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:border-emerald-500/50 dark:hover:border-emerald-500/50 hover:shadow-md transition-all flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{sector.icon}</span>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                      {sector.name}
                    </h4>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      {sector.count}
                    </span>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
