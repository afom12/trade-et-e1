"use client";

import { useState } from "react";
import {
  MessageSquare,
  Users,
  Globe,
  FileEdit,
  Ship,
  Handshake,
  TrendingUp,
  Building2,
  Sprout,
  Settings,
  ArrowRight,
  CheckCircle2,
  X,
  Clock,
  Target,
} from "lucide-react";

interface PackageItem {
  number: number;
  title: string;
  formServiceKey: string;
  description: string;
  price: string;
  priceSuffix?: string;
  icon: React.ComponentType<{ className?: string }>;
  isHighlighted?: boolean;
  idealFor: string;
  duration: string;
  deliverables: string[];
}

const group1Packages: PackageItem[] = [
  {
    number: 1,
    title: "Initial Business Consultation",
    formServiceKey: "Initial Business Consultation",
    description: "Get expert guidance on your business idea and next steps.",
    price: "ETB 5,000",
    priceSuffix: "/hour",
    icon: MessageSquare,
    idealFor: "Entrepreneurs, SMEs, or investors needing rapid expert evaluation of an idea, dilemma, or trade venture.",
    duration: "60-minute in-depth session",
    deliverables: [
      "1-on-1 strategic diagnostic with a certified trade & business advisor",
      "Opportunity and feasibility sanity-check for your proposed project",
      "Identification of immediate risks, regulatory barriers, and cost traps",
      "Actionable recommendations memo and prioritized next-step checklist delivered within 24 hours",
    ],
  },
  {
    number: 2,
    title: "Executive Business Consultation",
    formServiceKey: "Executive Business Consultation",
    description: "Strategic advisory for business leaders and decision-makers.",
    price: "ETB 7,500",
    priceSuffix: "/hour",
    icon: Users,
    idealFor: "Established enterprises, growth-stage SMEs, and business leaders seeking operational turnaround or scale.",
    duration: "Multi-hour deep-dive advisory",
    deliverables: [
      "Comprehensive diagnostic across operations, revenue streams, and cost structures",
      "Pricing architecture, margin defense, and financial model sensitivity analysis",
      "Digital transformation, ERP, CRM, and automation workflow recommendations",
      "HR organizational chart optimization, KPI frameworks, and tax efficiency review",
    ],
  },
  {
    number: 3,
    title: "Corporate & International Consultation",
    formServiceKey: "Corporate & International Consultation",
    description: "Support for international expansion and cross-border opportunities.",
    price: "ETB 10,000",
    priceSuffix: "/hour",
    icon: Globe,
    idealFor: "Multinationals, developmental institutions, foreign direct investors (FDI), and conglomerates.",
    duration: "Board-level & C-Suite advisory",
    deliverables: [
      "C-Suite & board-level strategic counsel on high-stakes ventures",
      "Ethiopian regulatory navigation, AfCFTA trade corridors, and FDI incentive alignment",
      "Foreign exchange management, repatriation structures, and risk hedging",
      "Joint venture structuring, bilateral negotiation advisory, and stakeholder management",
    ],
  },
  {
    number: 4,
    title: "Business & Project Idea Development",
    formServiceKey: "Business / Project Idea Development",
    description: "Turn your business ideas into viable, investable plans.",
    price: "ETB 29,800",
    icon: FileEdit,
    idealFor: "Aspiring entrepreneurs, diaspora returnees, and investors seeking high-potential business opportunities in Ethiopia.",
    duration: "1–2 weeks delivery",
    deliverables: [
      "Initial business concept refinement & commercial viability screening",
      "3 custom, fully fleshed-out project concepts backed by current local market data",
      "Comprehensive SWOT analysis and preliminary capex/opex breakdown",
      "Actionable 12-month implementation roadmap and resource requirement matrix",
    ],
  },
  {
    number: 5,
    title: "Import, Export & Market Entry Advisory",
    formServiceKey: "Import, Export & Market Entry",
    description: "Practical guidance for entering local and international markets.",
    price: "From ETB 35,000",
    icon: Ship,
    idealFor: "Exporters entering regional or global markets, and importers navigating foreign trade regulations.",
    duration: "2–3 weeks advisory sprint",
    deliverables: [
      "Target market selection, demand validation, and tariff/duty cost modeling",
      "Step-by-step import/export documentation checklist (LC, Phytosanitary, Bill of Lading, COO)",
      "Customs clearance procedure advisory and regulatory compliance review",
      "Pre-vetted trade buyer or verified supplier sourcing channels",
    ],
  },
];

const group2Packages: PackageItem[] = [
  {
    number: 6,
    title: "B2B Buyer & Supplier Connection",
    formServiceKey: "B2B Buyer / Supplier Connection",
    description: "We connect you with trusted buyers, suppliers and strategic partners.",
    price: "From ETB 30,000",
    icon: Handshake,
    idealFor: "Producers seeking wholesale buyers, and distributors searching for reliable domestic and international suppliers.",
    duration: "Ongoing matching pipeline",
    deliverables: [
      "Identification and vetting of prospective commercial buyers, importers, or suppliers",
      "Direct commercial introductions and facilitated introductory meetings",
      "Validation of buyer purchasing capacity and supplier fulfillment reliability",
      "Commercial terms advisory, sample verification guidance, and deal mediation support",
    ],
  },
  {
    number: 7,
    title: "Export Readiness Package",
    formServiceKey: "Export Readiness",
    description: "Prepare your business to meet international standards and access export markets.",
    price: "From ETB 45,000",
    icon: TrendingUp,
    idealFor: "Ethiopian manufacturers, farmers, and agro-processors looking to begin exporting products abroad.",
    duration: "3–4 weeks structured audit",
    deliverables: [
      "Complete product audit against destination market standards (EU, US, Middle East, AfCFTA)",
      "Packaging, labeling, and barcode compliance review for export markets",
      "Incoterms export pricing calculator (EXW, FOB, CIF) with freight cost modeling",
      "Export documentation portfolio preparation and certification guidance",
    ],
  },
  {
    number: 8,
    title: "Full SME Business Setup",
    formServiceKey: "Full SME Business Setup",
    description: "End-to-end support to legally establish and operationalize your business in Ethiopia.",
    price: "ETB 345,000",
    icon: Building2,
    isHighlighted: true,
    idealFor: "Founders, diaspora investors, and companies establishing an operational legal enterprise in Ethiopia.",
    duration: "6–8 weeks turnkey setup",
    deliverables: [
      "Bank-ready feasibility study and financial forecast suitable for loan or investor presentation",
      "Complete corporate visual identity: logo, color palette, business cards, and brand guide",
      "Modern responsive business website with custom domain and secure business emails",
      "Operational templates package: HR contracts, employee handbook, accounting spreadsheets, SOPs",
      "Commercial licensing, tax identification (TIN), and legal registration support",
    ],
  },
  {
    number: 9,
    title: "Investment-Grade Project Development",
    formServiceKey: "Investment-Grade Project Development",
    description: "Develop bankable projects and investment proposals for funding and growth.",
    price: "ETB 980,000",
    icon: Sprout,
    idealFor: "High-growth ventures, infrastructure projects, industrial manufacturers, and capital-raising firms.",
    duration: "8–12 weeks comprehensive development",
    deliverables: [
      "Institutional-grade market feasibility study and 5-year dynamic financial model",
      "Investor pitch deck, executive teaser, and confidential information memorandum (CIM)",
      "Comprehensive regulatory compliance, ESG framework, and risk mitigation architecture",
      "Capital-raising advisory, bank debt structuring, and investor presentation coaching",
    ],
  },
  {
    number: 10,
    title: "Full Business Execution & Management",
    formServiceKey: "Full Business Execution & Management",
    description: "Hands-on support to implement, manage and scale your business.",
    price: "From ETB 4,500,000",
    icon: Settings,
    idealFor: "Absentee owners, diaspora investors, holding groups, or newly formed firms needing dedicated executive execution.",
    duration: "Up to 12 months embedded management",
    deliverables: [
      "Embedded interim operational executive leadership and on-the-ground management",
      "End-to-end team talent acquisition, technical recruitment, onboarding, and staff training",
      "Implementation of company-wide SOPs, internal controls, and ERP/CRM infrastructure",
      "Rigorous financial controls, cash flow monitoring, management accounts, and audit readiness",
      "Go-to-market execution, B2B sales pipeline activation, and monthly KPI board reporting",
    ],
  },
];

export function ConsultancyPackagesGrid() {
  const [selectedPackage, setSelectedPackage] = useState<PackageItem | null>(null);
  const [mobileActiveTab, setMobileActiveTab] = useState<"group1" | "group2">("group1");

  const openDetails = (pkg: PackageItem) => {
    setSelectedPackage(pkg);
  };

  const closeDetails = () => {
    setSelectedPackage(null);
  };

  const handleApplyFromModal = (pkg: PackageItem) => {
    setSelectedPackage(null);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("select-consultancy-service", {
          detail: pkg.formServiceKey,
        })
      );
    }
    document.getElementById("consultancy-form")?.scrollIntoView({ behavior: "smooth" });
  };

  const renderCardColumn = (pkg: PackageItem) => {
    const Icon = pkg.icon;
    const isSpecial = pkg.isHighlighted;

    return (
      <div
        key={pkg.number}
        className={`flex flex-col justify-between p-3.5 sm:p-4 text-center transition-all ${
          isSpecial
            ? "bg-[#0c244b] text-white sm:-my-2.5 sm:py-6 rounded-2xl shadow-xl z-10 border-2 border-[#0c244b] dark:border-white/20"
            : "bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
        }`}
      >
        {/* Top: Icon + Title + Description */}
        <div>
          {/* Icon */}
          <div className="flex justify-center mb-3">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                isSpecial
                  ? "bg-white/10 text-white"
                  : "text-[#0c244b] dark:text-[#d4a520]"
              }`}
            >
              <Icon className="w-7 h-7" />
            </div>
          </div>

          {/* Title */}
          <h3
            className={`text-xs sm:text-[13px] font-bold leading-snug min-h-[36px] flex items-center justify-center ${
              isSpecial ? "text-white" : "text-slate-800 dark:text-white"
            }`}
          >
            {pkg.title}
          </h3>

          {/* Description: concise, light, easy on the eyes */}
          <p
            className={`mt-2 text-[11px] leading-relaxed min-h-[50px] flex items-center justify-center font-normal ${
              isSpecial ? "text-slate-200" : "text-slate-500 dark:text-slate-400"
            }`}
          >
            {pkg.description}
          </p>
        </div>

        {/* Bottom: Price + View Details Button */}
        <div className="mt-4 pt-3 border-t border-slate-100/80 dark:border-slate-800 flex flex-col items-center gap-2.5">
          <div
            className={`text-xs sm:text-[13.5px] font-bold tracking-tight whitespace-nowrap ${
              isSpecial ? "text-white" : "text-[#0c244b] dark:text-slate-100"
            }`}
          >
            {pkg.price}
            {pkg.priceSuffix && (
              <span
                className={`text-[10px] font-normal ml-0.5 ${
                  isSpecial ? "text-slate-300" : "text-slate-400"
                }`}
              >
                {pkg.priceSuffix}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => openDetails(pkg)}
            className={`w-full py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              isSpecial
                ? "bg-white text-[#0c244b] hover:bg-slate-100 shadow-sm"
                : "border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#0c244b] hover:text-[#0c244b] dark:hover:border-white dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            View Details
          </button>
        </div>
      </div>
    );
  };

  return (
    <section id="consultancy-packages" className="py-16 sm:py-20 lg:py-24 bg-[#fafbfc] dark:bg-slate-950">
      <div className="mx-auto max-w-[1420px] px-4 sm:px-6 lg:px-10">
        {/* Section header: clean, airy, un-concentrated */}
        <div className="text-center mb-12 sm:mb-16">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#0c244b] dark:text-white tracking-tight">
            Business Advisory Packages
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-500 dark:text-slate-400 max-w-2xl mx-auto font-normal">
            Professional support for every stage of your business journey.
          </p>
        </div>

        {/* ── Mobile Tab Switcher (Visible on small screens < md) ── */}
        <div className="flex md:hidden justify-center mb-6">
          <div className="inline-flex rounded-xl p-1 bg-slate-200/70 dark:bg-slate-800 text-xs font-bold w-full max-w-sm">
            <button
              type="button"
              onClick={() => setMobileActiveTab("group1")}
              className={`flex-1 py-2 rounded-lg text-center transition ${
                mobileActiveTab === "group1"
                  ? "bg-[#0c244b] text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              Advisory & Entry (1–5)
            </button>
            <button
              type="button"
              onClick={() => setMobileActiveTab("group2")}
              className={`flex-1 py-2 rounded-lg text-center transition ${
                mobileActiveTab === "group2"
                  ? "bg-[#0c244b] text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              Growth & Setup (6–10)
            </button>
          </div>
        </div>

        {/* ── Mobile Horizontal Card Track (smooth swipe on mobile) ── */}
        <div className="block md:hidden">
          <div className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide gap-3.5 pb-4 px-1">
            {(mobileActiveTab === "group1" ? group1Packages : group2Packages).map((pkg) => (
              <div
                key={pkg.number}
                className="w-[260px] shrink-0 snap-center rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs"
              >
                {/* Top Number Header */}
                <div className="bg-[#0c244b] text-white py-1 text-center font-bold text-xs">
                  {pkg.number}
                </div>
                {renderCardColumn(pkg)}
              </div>
            ))}
          </div>
          <p className="text-center text-[11px] text-slate-400 mt-1">
            ← Swipe to view all 5 packages in this group →
          </p>
        </div>

        {/* ── Desktop & Tablet: 2 Group Blocks with 5 Columns Each (Exact layout from image) ── */}
        <div className="hidden md:grid grid-cols-1 xl:grid-cols-2 gap-8 items-start">
          {/* ── Group 1: Advisory & Market Entry ── */}
          <div className="flex flex-col items-center">
            {/* Dark Navy Pill Header */}
            <div className="bg-[#0c244b] text-white text-xs sm:text-sm font-bold px-8 py-2 rounded-t-xl shadow-xs z-10">
              Advisory & Market Entry
            </div>

            {/* 5-Column Unified Card Container */}
            <div className="w-full rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden -mt-px">
              {/* Number Bar Header */}
              <div className="grid grid-cols-5 bg-[#0c244b] text-white text-xs font-bold text-center border-b border-white/10">
                {group1Packages.map((pkg) => (
                  <div key={pkg.number} className="py-1 border-r border-white/10 last:border-r-0">
                    {pkg.number}
                  </div>
                ))}
              </div>

              {/* 5 Package Columns */}
              <div className="grid grid-cols-5 divide-x divide-slate-100 dark:divide-slate-800">
                {group1Packages.map((pkg) => renderCardColumn(pkg))}
              </div>
            </div>
          </div>

          {/* ── Group 2: Growth, Investment & Execution ── */}
          <div className="flex flex-col items-center">
            {/* Dark Navy Pill Header */}
            <div className="bg-[#0c244b] text-white text-xs sm:text-sm font-bold px-8 py-2 rounded-t-xl shadow-xs z-10">
              Growth, Investment & Execution
            </div>

            {/* 5-Column Unified Card Container with Column 8 Elevated */}
            <div className="w-full rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-visible -mt-px">
              {/* Number Bar Header */}
              <div className="grid grid-cols-5 bg-[#0c244b] text-white text-xs font-bold text-center border-b border-white/10">
                {group2Packages.map((pkg) => (
                  <div key={pkg.number} className="py-1 border-r border-white/10 last:border-r-0">
                    {pkg.number}
                  </div>
                ))}
              </div>

              {/* 5 Package Columns (Column 8 is highlighted and elevated) */}
              <div className="grid grid-cols-5 divide-x divide-slate-100 dark:divide-slate-800">
                {group2Packages.map((pkg) => renderCardColumn(pkg))}
              </div>
            </div>
          </div>
        </div>

        {/* Disclaimer note */}
        <p className="mt-12 text-center text-xs text-slate-400 dark:text-slate-500 max-w-3xl mx-auto leading-relaxed">
          All prices exclude VAT. Final scope, deliverables, timeline and quotation are confirmed after assessment.
          B2B success-based commissions, where applicable, are separate.
        </p>
      </div>

      {/* ── View Details Interactive Modal ── */}
      {selectedPackage && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={closeDetails}
        >
          <div
            className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={closeDetails}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition cursor-pointer"
              aria-label="Close details"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header with Icon, Number, Title */}
            <div className="flex items-start gap-4 pr-8 mb-6">
              <div className="w-13 h-13 rounded-2xl bg-slate-50 dark:bg-slate-800 text-[#0c244b] dark:text-[#d4a520] border border-slate-100 dark:border-slate-700 flex items-center justify-center shrink-0">
                <selectedPackage.icon className="w-6 h-6" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0c244b]/10 dark:bg-white/10 text-[#0c244b] dark:text-[#d4a520] text-[11px] font-semibold mb-1.5">
                  Package #{selectedPackage.number}
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">
                  {selectedPackage.title}
                </h3>
                <div className="mt-1 text-base font-bold text-[#0c244b] dark:text-slate-100">
                  {selectedPackage.price}
                  {selectedPackage.priceSuffix && (
                    <span className="text-xs text-slate-400 font-normal ml-1">
                      {selectedPackage.priceSuffix}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Summary description */}
            <p className="text-sm text-slate-600 dark:text-slate-300 font-normal leading-relaxed mb-6 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
              {selectedPackage.description}
            </p>

            {/* Key Deliverables */}
            <div className="mb-6">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3 flex items-center gap-1.5">
                <Target className="w-4 h-4 text-[#0c244b] dark:text-[#d4a520]" />
                What is Included & Key Deliverables
              </h4>
              <ul className="space-y-2.5">
                {selectedPackage.deliverables.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-normal">
                    <CheckCircle2 className="w-4 h-4 text-[#1a6b3c] dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Ideal For & Duration Meta */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block mb-1">
                  Ideal For
                </span>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-normal leading-relaxed">
                  {selectedPackage.idealFor}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block mb-1 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-400" />
                  Timeframe / Format
                </span>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-normal leading-relaxed">
                  {selectedPackage.duration}
                </p>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={closeDetails}
                className="w-full sm:w-auto px-5 py-2.5 rounded-full border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleApplyFromModal(selectedPackage)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-b from-[#183d78] via-[#0c244b] to-[#081a38] text-white text-xs font-semibold border-t border-white/20 shadow-[0_4px_12px_rgba(12,36,75,0.22)] hover:shadow-[0_6px_16px_rgba(12,36,75,0.32)] hover:-translate-y-0.5 active:translate-y-0.5 transition-all duration-150 cursor-pointer group"
              >
                <span>Apply for this Package</span>
                <ArrowRight className="w-3.5 h-3.5 text-white/90 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
