"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import {
  FileText,
  Building,
  Globe2,
  Share2,
  BookOpen,
  BarChart3,
  Send,
  CheckCircle2,
  Loader2,
  AlertCircle,
  X,
  Target,
  Upload,
  ImageIcon,
  Trash2,
  Clock,
  Briefcase,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import {
  BUSINESS_SECTORS,
  INVESTMENT_SIZES,
  TIMELINES,
} from "@/lib/validation/consultancy";

export interface PackageData {
  number: number;
  title: string;
  categoryTag: string;
  formServiceKey: string;
  themeColor: "blue" | "green" | "amber";
  image: string;
  description: string;
  price: string;
  idealFor: string;
  duration: string;
  deliverables: string[];
}

export const packagesList: PackageData[] = [
  {
    number: 1,
    title: "Initial Business Consultation",
    categoryTag: "Diagnostic & Strategic Assessment",
    formServiceKey: "Initial Business Consultation",
    themeColor: "blue",
    image:
      "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=500&q=80",
    description:
      "One-on-one consultation to assess your business, trade or investment challenge and provide practical next steps.",
    price: "ETB 5,000 / hour",
    idealFor: "Entrepreneurs, SMEs & Investors seeking quick clarity",
    duration: "60-minute in-depth session",
    deliverables: [
      "1-on-1 strategic diagnostic with a certified trade advisor",
      "Opportunity & feasibility sanity-check for your proposed project",
      "Immediate identification of risks, regulatory barriers & cost traps",
      "Actionable recommendations memo & prioritized next-step checklist",
    ],
  },
  {
    number: 2,
    title: "Executive Business Consultation",
    categoryTag: "Operations & Turnaround Advisory",
    formServiceKey: "Executive Business Consultation",
    themeColor: "green",
    image:
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=500&q=80",
    description:
      "In-depth advisory on strategy, operations, pricing, finance, B2B growth, marketing, HR, digital transformation, tax and performance.",
    price: "ETB 7,500 / hour",
    idealFor: "Established enterprises & growth-stage SMEs",
    duration: "Multi-hour structured advisory",
    deliverables: [
      "Comprehensive diagnostic across operations, revenue & cost structures",
      "Pricing architecture, margin defense & financial model review",
      "Digital transformation, ERP, CRM & automated workflows plan",
      "HR organizational chart optimization, KPI frameworks & tax advice",
    ],
  },
  {
    number: 3,
    title: "Corporate & International Consultation",
    categoryTag: "Board-Level & FDI Strategic Counsel",
    formServiceKey: "Corporate & International Consultation",
    themeColor: "amber",
    image:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=500&q=80",
    description:
      "Senior-level advisory for large companies, international organizations, foreign investors and complex multi-market assignments.",
    price: "ETB 10,000 / hour",
    idealFor: "Corporations, Multinationals & Foreign Investors",
    duration: "Board-level & C-Suite advisory",
    deliverables: [
      "C-Suite strategic counsel on high-stakes ventures & joint ventures",
      "Ethiopian regulatory navigation, AfCFTA corridors & FDI incentives",
      "Forex allocation strategy, capital repatriation & risk hedging",
      "Bilateral negotiations, high-level partner screening & agreements",
    ],
  },
  {
    number: 4,
    title: "Business & Project Idea Development",
    categoryTag: "Idea Validation & Commercial Roadmap",
    formServiceKey: "Business / Project Idea Development",
    themeColor: "green",
    image:
      "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=500&q=80",
    description:
      "Business concept development, 3 detailed project ideas with market validation, SWOT and complete implementation roadmap.",
    price: "ETB 29,800",
    idealFor: "Aspiring founders & Diaspora investors",
    duration: "1–2 weeks delivery",
    deliverables: [
      "Commercial concept refinement & viability stress-testing",
      "3 custom project concepts backed by current local market data",
      "Comprehensive SWOT analysis & projected capital requirements",
      "12-month implementation roadmap & resource requirement matrix",
    ],
  },
  {
    number: 5,
    title: "Import, Export & Market Entry Advisory",
    categoryTag: "Trade Procedures & Customs Strategy",
    formServiceKey: "Import, Export & Market Entry",
    themeColor: "blue",
    image:
      "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=500&q=80",
    description:
      "Target market selection, import/export procedures, international sourcing, documentation and cross-border entry planning.",
    price: "From ETB 35,000",
    idealFor: "Exporters, Importers & Regional Traders",
    duration: "2–3 weeks structured sprint",
    deliverables: [
      "Target market selection, demand validation & tariff modeling",
      "Step-by-step documentation checklist (LCs, Certificates of Origin)",
      "Ethiopian customs clearance procedures & compliance review",
      "Pre-vetted international trade buyer or supplier sourcing channels",
    ],
  },
  {
    number: 6,
    title: "B2B Buyer / Supplier & Market Connection",
    categoryTag: "Commercial Matchmaking & Verification",
    formServiceKey: "B2B Buyer / Supplier Connection",
    themeColor: "blue",
    image:
      "https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=500&q=80",
    description:
      "Identify, verify and connect with relevant buyers, suppliers, distributors and business partners locally and internationally.",
    price: "From ETB 30,000",
    idealFor: "Manufacturers, Wholesale Buyers & Distributors",
    duration: "Ongoing matching pipeline",
    deliverables: [
      "Identification & vetting of prospective commercial buyers / suppliers",
      "Direct commercial introductions & facilitated introductory meetings",
      "Independent validation of purchasing capacity & counterparty integrity",
      "Negotiation guidance, commercial contract terms & sample testing",
    ],
  },
  {
    number: 7,
    title: "Export Readiness Package",
    categoryTag: "Quality Standards & Global Compliance",
    formServiceKey: "Export Readiness",
    themeColor: "amber",
    image:
      "https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&w=500&q=80",
    description:
      "Product assessment, international standards, packaging, labeling, export pricing, documentation and market preparation.",
    price: "From ETB 45,000",
    idealFor: "Ethiopian Agro-Processors & Manufacturers",
    duration: "3–4 weeks comprehensive audit",
    deliverables: [
      "Complete product audit against destination market standards",
      "Packaging, labeling & barcode compliance review for export markets",
      "Incoterms export pricing calculator (EXW, FOB, CIF) with freight modeling",
      "Export documentation portfolio preparation & certification guidance",
    ],
  },
  {
    number: 8,
    title: "Full SME Business Setup",
    categoryTag: "Turnkey Enterprise Launch",
    formServiceKey: "Full SME Business Setup",
    themeColor: "green",
    image:
      "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=500&q=80",
    description:
      "Feasibility study & business plan, branding, website, business systems, licensing support and go-to-market planning.",
    price: "ETB 345,000",
    idealFor: "Founders & Diaspora launching new firms",
    duration: "6–8 weeks turnkey execution",
    deliverables: [
      "Bank-ready feasibility study & financial forecast suitable for loan/equity",
      "Corporate visual identity: logo, official color palette & brand guidelines",
      "Responsive business website with custom domain & professional emails",
      "Operational templates package: HR contracts, SOPs & basic accounting",
      "Commercial licensing, tax identification (TIN) & registration support",
    ],
  },
  {
    number: 9,
    title: "Investment-Grade Project Development",
    categoryTag: "Institutional Feasibility & Capital Raising",
    formServiceKey: "Investment-Grade Project Development",
    themeColor: "blue",
    image:
      "https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=500&q=80",
    description:
      "In-depth feasibility, investor-grade business plan, dynamic financial model, pitch deck, teaser, funding guidance and compliance.",
    price: "ETB 980,000",
    idealFor: "Industrial projects, Developers & High-growth ventures",
    duration: "8–12 weeks institutional development",
    deliverables: [
      "Institutional-grade market feasibility study & 5-year financial model",
      "Investor pitch deck, executive teaser & confidential memorandum",
      "Regulatory compliance, ESG framework & risk mitigation architecture",
      "Bank debt structuring advisory, DFIs presentation & investor coaching",
    ],
  },
];

export const package10: PackageData = {
  number: 10,
  title: "Full Business Execution & Management",
  categoryTag: "Embedded Executive Leadership",
  formServiceKey: "Full Business Execution & Management",
  themeColor: "amber",
  image:
    "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=500&q=80",
  description:
    "End-to-end execution: operational leadership, recruitment, systems, ERP/CRM, training, marketing and performance management (up to 12 months).",
  price: "From ETB 4,500,000",
  idealFor: "Absentee owners, Diaspora investors & Holding conglomerates",
  duration: "Up to 12 months embedded management",
  deliverables: [
    "Embedded interim operational executive leadership & on-the-ground management",
    "End-to-end team recruitment, technical hiring, staff onboarding & training",
    "Company-wide Standard Operating Procedures (SOPs), internal controls & ERP/CRM",
    "Financial controls, cash-flow monitoring, management accounts & audit readiness",
    "Go-to-market execution, B2B sales pipeline & monthly board reporting",
  ],
};

const addonsList = [
  { icon: FileText, title: "Investor Pitch Deck (up to 15 slides)", price: "ETB 29,000" },
  { icon: Building, title: "Company Profile + Logo", price: "ETB 18,500" },
  { icon: Globe2, title: "Starter Website (1–3 pages)", price: "ETB 14,900" },
  { icon: Share2, title: "Social Media Launch Kit", price: "ETB 9,500" },
  { icon: BookOpen, title: "Staff Training Manual (custom)", price: "ETB 25,000" },
  { icon: BarChart3, title: "Monthly Marketing Management", price: "ETB 45,000 / month" },
];

export function ConsultancyMainContent() {
  // ── Modal State: Active Package for Application ──
  const [activePackage, setActivePackage] = useState<PackageData | null>(null);

  // ── Package Application Form State ──
  const [pkgFullName, setPkgFullName] = useState("");
  const [pkgPhone, setPkgPhone] = useState("");
  const [pkgEmail, setPkgEmail] = useState("");
  const [pkgSector, setPkgSector] = useState<string>(BUSINESS_SECTORS[0]);
  const [pkgCompany, setPkgCompany] = useState("");
  const [pkgCity, setPkgCity] = useState("Addis Ababa, Ethiopia");
  const [pkgDetails, setPkgDetails] = useState("");
  const [pkgInvestment, setPkgInvestment] = useState("");
  const [pkgTimeline, setPkgTimeline] = useState("");
  const [pkgDisclaimer, setPkgDisclaimer] = useState(true);

  // Attachment state for package application
  const [attachmentFile, setAttachmentFile] = useState<{
    name: string;
    type: string;
    sizeFormatted: string;
    base64: string;
    isImage: boolean;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [pkgLoading, setPkgLoading] = useState(false);
  const [pkgError, setPkgError] = useState<string | null>(null);
  const [pkgSuccess, setPkgSuccess] = useState(false);

  // Listen to custom hero events
  useEffect(() => {
    const handleSelect = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail) {
        const found =
          packagesList.find((p) => p.formServiceKey === customEvent.detail) ||
          (package10.formServiceKey === customEvent.detail ? package10 : null);
        if (found) {
          openPackageCard(found);
        }
      }
    };
    window.addEventListener("select-consultancy-service", handleSelect);
    return () => window.removeEventListener("select-consultancy-service", handleSelect);
  }, []);

  const openPackageCard = (pkg: PackageData) => {
    setActivePackage(pkg);
    setPkgError(null);
    setPkgSuccess(false);
  };

  const closePackageCard = () => {
    setActivePackage(null);
    setPkgError(null);
    setPkgSuccess(false);
  };

  // Handle File Upload (read as Data URL base64)
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size limit: 10MB
    if (file.size > 10 * 1024 * 1024) {
      setPkgError("File size exceeds 10MB. Please choose a smaller image or document.");
      return;
    }

    setPkgError(null);
    const sizeInMB = (file.size / (1024 * 1024)).toFixed(2);
    const isImage = file.type.startsWith("image/");

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAttachmentFile({
          name: file.name,
          type: file.type || "application/octet-stream",
          sizeFormatted: `${sizeInMB} MB`,
          base64: reader.result,
          isImage,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const removeAttachment = () => {
    setAttachmentFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Handle Package Application Submission
  const handlePackageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePackage) return;
    setPkgError(null);

    const detailsTrimmed = pkgDetails.trim();
    if (detailsTrimmed.length < 10) {
      setPkgError("Please provide at least 10 characters about your project or inquiry.");
      return;
    }

    setPkgLoading(true);

    try {
      const payload = {
        fullName: pkgFullName,
        companyOrg: pkgCompany || undefined,
        phone: pkgPhone,
        email: pkgEmail,
        countryCity: pkgCity || "Addis Ababa, Ethiopia",
        applicantType: "SME / Existing Business",
        sector: pkgSector,
        serviceInterested: activePackage.formServiceKey,
        needDescription: `Application for ${activePackage.title} (${pkgSector})`,
        businessDetails: detailsTrimmed,
        investmentSize: pkgInvestment || undefined,
        timeline: pkgTimeline || undefined,
        preferredMode: "Online",
        disclaimerAccepted: pkgDisclaimer,
        attachmentName: attachmentFile?.name,
        attachmentType: attachmentFile?.type,
        attachmentData: attachmentFile?.base64,
      };

      const res = await fetch("/api/consultancy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit application.");
      }
      setPkgSuccess(true);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setPkgError(err.message);
      } else {
        setPkgError("An unexpected error occurred. Please try again.");
      }
    } finally {
      setPkgLoading(false);
    }
  };

  // Modern, refined color theme mapping
  // Modern, realistic executive color theme mapping (grounded tones, non-neon, tactile depth)
  const colorMap = {
    blue: {
      badgeBg: "bg-[#183968] text-white shadow-2xs",
      tagBg: "bg-blue-50/80 text-[#183968] border-blue-200/80 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-900",
      titleColor: "text-slate-900 dark:text-white",
      priceColor: "text-[#183968] dark:text-blue-300",
      btnClass:
        "bg-gradient-to-b from-[#1f4377] to-[#122c54] hover:from-[#265291] hover:to-[#163768] text-white border-t border-white/20 border-b border-[#0a1b36] shadow-[0_1px_3px_rgba(18,44,84,0.25)] hover:shadow-[0_2px_6px_rgba(18,44,84,0.35)] active:translate-y-0.5 active:shadow-2xs",
      border: "border-slate-200/90 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600",
    },
    green: {
      badgeBg: "bg-[#185334] text-white shadow-2xs",
      tagBg: "bg-emerald-50/80 text-[#185334] border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900",
      titleColor: "text-slate-900 dark:text-white",
      priceColor: "text-[#185334] dark:text-emerald-300",
      btnClass:
        "bg-gradient-to-b from-[#1e613d] to-[#134329] hover:from-[#25774b] hover:to-[#185334] text-white border-t border-white/20 border-b border-[#0b2718] shadow-[0_1px_3px_rgba(19,67,41,0.25)] hover:shadow-[0_2px_6px_rgba(19,67,41,0.35)] active:translate-y-0.5 active:shadow-2xs",
      border: "border-slate-200/90 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600",
    },
    amber: {
      badgeBg: "bg-[#9a6712] text-white font-semibold shadow-2xs",
      tagBg: "bg-amber-50/80 text-[#9a6712] border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900",
      titleColor: "text-slate-900 dark:text-white",
      priceColor: "text-[#9a6712] dark:text-amber-400",
      btnClass:
        "bg-gradient-to-b from-[#aa7318] to-[#7c510e] hover:from-[#bd811d] hover:to-[#8e5c10] text-white border-t border-white/25 border-b border-[#543608] shadow-[0_1px_3px_rgba(124,81,14,0.25)] hover:shadow-[0_2px_6px_rgba(124,81,14,0.35)] active:translate-y-0.5 active:shadow-2xs",
      border: "border-slate-200/90 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600",
    },
  };

  return (
    <section id="consultancy-packages" className="py-12 sm:py-20 bg-gradient-to-b from-white via-slate-50/70 to-white dark:bg-slate-950 font-sans">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 space-y-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#9a6712] dark:text-amber-400">
              Expert Business & Trade Advisory
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Our Consultancy Packages
            </h2>
            <p className="text-xs sm:text-sm font-normal text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
              Practical Solutions for Real Business Impact. Review the complete scope, duration and key deliverables for each package, and apply directly.
            </p>
          </div>
          <div className="md:text-right">
            <span className="text-xs sm:text-sm font-medium text-[#183968] dark:text-blue-400 block">
              &ldquo;Your Success is Our Business.&rdquo;
            </span>
            <span className="text-xs font-normal text-slate-400">Certified Senior Trade Consultants</span>
          </div>
        </div>

        {/* 3-Column Responsive Grid for Packages 1–9 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {packagesList.map((pkg) => {
            const styles = colorMap[pkg.themeColor];
            return (
              <div
                key={pkg.number}
                className={`rounded-2xl border ${styles.border} bg-white dark:bg-slate-900 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between overflow-hidden group`}
              >
                {/* Card Top: Number, Category Tag, Image Banner */}
                <div>
                  {/* Image Thumbnail Banner with Crisp Lighting */}
                  <div className="relative w-full h-40 sm:h-44 overflow-hidden bg-slate-100 dark:bg-slate-800">
                    <Image
                      src={pkg.image}
                      alt={pkg.title}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/10" />

                    {/* Top Chips */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                      <div
                        className={`w-7 h-7 rounded-full ${styles.badgeBg} text-xs font-semibold flex items-center justify-center shrink-0 shadow-xs`}
                      >
                        {pkg.number}
                      </div>
                      <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-slate-950/70 text-white backdrop-blur-xs border border-white/20 truncate shadow-xs">
                        {pkg.categoryTag}
                      </span>
                    </div>
                  </div>

                  {/* Card Content & Details */}
                  <div className="p-4 sm:p-5 space-y-3.5">
                    {/* Title & Price Row */}
                    <div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white leading-snug">
                        {pkg.title}
                      </h3>
                      <div className="flex items-baseline justify-between pt-1.5 pb-0.5">
                        <span className={`text-base sm:text-lg font-bold ${styles.priceColor}`}>
                          {pkg.price}
                        </span>
                        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {pkg.duration}
                        </span>
                      </div>
                      <p className="text-xs font-normal text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                        {pkg.description}
                      </p>
                    </div>

                    {/* What is Included / Key Deliverables (In Light Elevated Box) */}
                    <div className="bg-slate-50/80 dark:bg-slate-800/40 rounded-xl p-3 border border-slate-100 dark:border-slate-800/60 space-y-2">
                      <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <Target className="w-3.5 h-3.5 text-[#183968]" />
                        What&apos;s Included & Key Deliverables:
                      </h4>
                      <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                        {pkg.deliverables.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#185334] shrink-0 mt-0.5" />
                            <span className="leading-relaxed text-[11px] sm:text-xs font-normal">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Target Audience badge */}
                    <div className="pt-1 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                      <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Ideal for:</span> {pkg.idealFor}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Footer: Compact, Realistic Tactile Action Button (Minimized Width & Height) */}
                <div className="p-4 sm:p-5 pt-0 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800/60 mt-1">
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 font-normal">
                    Advisory Service
                  </span>
                  <button
                    type="button"
                    aria-label={`Apply for this Package: ${pkg.title}`}
                    onClick={() => openPackageCard(pkg)}
                    className={`w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-md ${styles.btnClass} text-xs font-medium tracking-wide transition-all cursor-pointer`}
                  >
                    <span>Apply for this Package</span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-80" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Package 10: Full Business Execution & Management (Feature Card) */}
        <div className="rounded-3xl border border-amber-300/80 dark:border-amber-900/60 bg-gradient-to-br from-amber-50/70 via-white to-amber-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-amber-950/20 shadow-xs hover:shadow-md transition-shadow p-5 sm:p-8 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-amber-200/80 dark:border-amber-900/40">
            <div className="flex items-start gap-3.5">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#9a6712] text-white font-semibold text-sm flex items-center justify-center shrink-0 shadow-xs">
                10
              </div>
              <div>
                <span className="text-xs font-medium uppercase tracking-wider text-[#9a6712] dark:text-amber-400 block">
                  {package10.categoryTag}
                </span>
                <h3 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {package10.title}
                </h3>
              </div>
            </div>
            <div className="text-left md:text-right">
              <span className="text-lg sm:text-xl font-bold text-[#9a6712] dark:text-amber-400 block">
                {package10.price}
              </span>
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                {package10.duration}
              </span>
            </div>
          </div>

          <p className="text-xs sm:text-sm font-normal text-slate-600 dark:text-slate-300 leading-relaxed max-w-4xl">
            {package10.description}
          </p>

          <div className="bg-white/90 dark:bg-slate-800/50 rounded-2xl p-4 border border-amber-200/70 dark:border-slate-800 space-y-2.5">
            <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Target className="w-4 h-4 text-[#9a6712]" />
              What&apos;s Included in Full Management:
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs text-slate-700 dark:text-slate-200">
              {package10.deliverables.map((item, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#185334] shrink-0 mt-0.5" />
                  <span className="text-xs font-normal leading-relaxed">{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-amber-200/50 dark:border-amber-900/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <span className="text-xs font-normal text-slate-500">
              <span className="font-medium text-slate-700 dark:text-slate-300">Target Audience:</span> {package10.idealFor}
            </span>
            <button
              type="button"
              aria-label="Apply for this Package: Full Business Execution & Management"
              onClick={() => openPackageCard(package10)}
              className="w-auto inline-flex items-center justify-center gap-2 px-5 py-2 rounded-md bg-gradient-to-b from-[#aa7318] to-[#7c510e] hover:from-[#bd811d] hover:to-[#8e5c10] text-white font-medium text-xs tracking-wide border-t border-white/25 border-b border-[#543608] shadow-[0_1px_3px_rgba(124,81,14,0.25)] hover:shadow-[0_2px_6px_rgba(124,81,14,0.35)] active:translate-y-0.5 active:shadow-2xs transition-all cursor-pointer"
            >
              <span>Apply for Execution & Management</span>
              <ChevronRight className="w-4 h-4 opacity-80" />
            </button>
          </div>
        </div>

        {/* Add-On Specialized Services Strip (Bright, Luminous Light Container) */}
        <div className="rounded-3xl bg-gradient-to-br from-amber-50/60 via-white to-blue-50/50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 p-6 sm:p-8 border border-amber-200/80 dark:border-slate-700 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-700 pb-4">
            <div>
              <h3 className="text-base sm:text-lg font-bold tracking-wide text-slate-900 dark:text-white">
                Add-On Specialized Services
              </h3>
              <p className="text-xs font-normal text-slate-600 dark:text-slate-400">
                Available with any consultation package or requested on demand.
              </p>
            </div>
            <div className="text-xs font-medium text-amber-800 dark:text-amber-400 flex items-center gap-1.5 bg-amber-100/70 dark:bg-amber-950/50 px-3 py-1.5 rounded-full border border-amber-300/60 dark:border-amber-900/50">
              <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Full NDA & Confidentiality Guaranteed</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            {addonsList.map((addon, i) => (
              <div
                key={i}
                className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 flex flex-col justify-between shadow-2xs hover:shadow-sm hover:border-amber-400/60 transition-all"
              >
                <div className="space-y-1.5 mb-2">
                  <addon.icon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span className="font-medium text-slate-800 dark:text-slate-100 block text-xs leading-snug">{addon.title}</span>
                </div>
                <span className="font-bold text-amber-700 dark:text-amber-400 text-xs">{addon.price}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 4 Poster Disclaimers Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 font-normal">
          <p className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
            <span>Prices are VAT not inclusive.</span>
          </p>
          <p className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
            <span>B2B connection fees are separate from commissions.</span>
          </p>
          <p className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
            <span>Final quotation provided after assessment.</span>
          </p>
          <p className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
            <span>Customized packages available upon request.</span>
          </p>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          PACKAGE APPLICATION MODAL (Opens when clicking Apply on any package)
         ══════════════════════════════════════════════════════════════ */}
      {activePackage && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] flex items-center justify-center p-3 pb-24 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200 font-sans"
          onClick={closePackageCard}
        >
          <div
            className="relative w-full max-w-2xl max-h-[82vh] sm:max-h-[88vh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="sticky top-0 z-10 bg-[#0c244b] text-white p-3.5 sm:p-4 flex items-start justify-between gap-3 border-b border-white/10 shadow-xs">
              <div className="flex items-start gap-2.5">
                <div
                  className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full ${colorMap[activePackage.themeColor].badgeBg} text-white font-semibold text-xs sm:text-sm flex items-center justify-center shrink-0 shadow-xs`}
                >
                  {activePackage.number}
                </div>
                <div>
                  <span className="text-[10px] uppercase font-medium tracking-wider text-[#d4a520] block">
                    Consultancy Package Application
                  </span>
                  <h3 className="text-sm sm:text-base font-semibold text-white leading-tight">
                    {activePackage.title}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="px-2 py-0.5 rounded-full bg-white/20 text-[#f59e0b] text-[11px] font-semibold">
                      {activePackage.price}
                    </span>
                    <span className="text-[11px] font-normal text-slate-300">
                      • {activePackage.duration}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={closePackageCard}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-3.5 sm:p-5 space-y-3.5">
              {pkgSuccess ? (
                <div className="text-center py-8 space-y-3.5">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-base sm:text-lg font-bold text-[#0c244b] dark:text-white">
                      Application Received!
                    </h4>
                    <p className="text-xs sm:text-sm font-medium text-emerald-600 dark:text-emerald-400">
                      Package: {activePackage.title}
                    </p>
                  </div>
                  <p className="text-xs font-normal text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                    Thank you, <span className="font-medium text-slate-800 dark:text-slate-100">{pkgFullName}</span>. Your consultation request for the <span className="font-medium text-slate-800 dark:text-slate-100">{pkgSector}</span> sector
                    {attachmentFile ? ` with your attached file (${attachmentFile.name})` : ""}{" "}
                    has been delivered. Our senior consultants will review your project and contact you within 24 hours.
                  </p>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={closePackageCard}
                      className="px-5 py-2 rounded-md bg-[#0c244b] hover:bg-[#123875] text-white text-xs font-semibold shadow-xs transition active:translate-y-0.5 cursor-pointer"
                    >
                      Done / Close
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Package Included Deliverables Summary in Modal */}
                  <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                      <Target className="w-3.5 h-3.5 text-[#0052cc]" />
                      <span>Scope of Deliverables in this Package:</span>
                    </div>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-slate-600 dark:text-slate-300 font-normal">
                      {activePackage.deliverables.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span className="leading-snug">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Streamlined Application Form */}
                  <form onSubmit={handlePackageSubmit} className="space-y-3 text-xs">
                    {pkgError && (
                      <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs flex items-center gap-2 border border-red-200">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{pkgError}</span>
                      </div>
                    )}

                    {/* Row 1: Full Name & Business Sector */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor="pkg-fullName" className="block font-medium text-slate-700 dark:text-slate-300 mb-0.5">
                          Full Name *
                        </label>
                        <input
                          id="pkg-fullName"
                          required
                          value={pkgFullName}
                          onChange={(e) => setPkgFullName(e.target.value)}
                          placeholder="e.g. Abebe Bikila"
                          className="w-full h-8 sm:h-9 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 text-xs bg-slate-50/50 dark:bg-slate-800 focus:outline-none focus:border-[#0c244b]"
                        />
                      </div>

                      <div>
                        <label htmlFor="pkg-sector" className="block font-medium text-slate-700 dark:text-slate-300 mb-0.5">
                          Business Sector *
                        </label>
                        <select
                          id="pkg-sector"
                          required
                          value={pkgSector}
                          onChange={(e) => setPkgSector(e.target.value)}
                          className="w-full h-8 sm:h-9 rounded-lg border border-slate-300 dark:border-slate-700 px-2 text-xs bg-slate-50/50 dark:bg-slate-800 focus:outline-none focus:border-[#0c244b]"
                        >
                          {BUSINESS_SECTORS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Row 2: Phone & Email */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor="pkg-phone" className="block font-medium text-slate-700 dark:text-slate-300 mb-0.5">
                          Phone / WhatsApp *
                        </label>
                        <input
                          id="pkg-phone"
                          required
                          type="tel"
                          value={pkgPhone}
                          onChange={(e) => setPkgPhone(e.target.value)}
                          placeholder="+251 9... / International"
                          className="w-full h-8 sm:h-9 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 text-xs bg-slate-50/50 dark:bg-slate-800 focus:outline-none focus:border-[#0c244b]"
                        />
                      </div>

                      <div>
                        <label htmlFor="pkg-email" className="block font-medium text-slate-700 dark:text-slate-300 mb-0.5">
                          Email Address *
                        </label>
                        <input
                          id="pkg-email"
                          required
                          type="email"
                          value={pkgEmail}
                          onChange={(e) => setPkgEmail(e.target.value)}
                          placeholder="name@example.com"
                          className="w-full h-8 sm:h-9 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 text-xs bg-slate-50/50 dark:bg-slate-800 focus:outline-none focus:border-[#0c244b]"
                        />
                      </div>
                    </div>

                    {/* Row 3: Company & City */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor="pkg-company" className="block font-medium text-slate-700 dark:text-slate-300 mb-0.5">
                          Company Name (Optional)
                        </label>
                        <input
                          id="pkg-company"
                          value={pkgCompany}
                          onChange={(e) => setPkgCompany(e.target.value)}
                          placeholder="Company name (optional)"
                          className="w-full h-8 sm:h-9 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 text-xs bg-slate-50/50 dark:bg-slate-800 focus:outline-none focus:border-[#0c244b]"
                        />
                      </div>

                      <div>
                        <label htmlFor="pkg-city" className="block font-medium text-slate-700 dark:text-slate-300 mb-0.5">
                          City / Country *
                        </label>
                        <input
                          id="pkg-city"
                          required
                          value={pkgCity}
                          onChange={(e) => setPkgCity(e.target.value)}
                          placeholder="e.g. Addis Ababa, Ethiopia"
                          className="w-full h-8 sm:h-9 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 text-xs bg-slate-50/50 dark:bg-slate-800 focus:outline-none focus:border-[#0c244b]"
                        />
                      </div>
                    </div>

                    {/* Row 4: Project Details / Description */}
                    <div>
                      <label htmlFor="pkg-details" className="block font-medium text-slate-700 dark:text-slate-300 mb-0.5">
                        Project Details & Specific Goals *
                      </label>
                      <textarea
                        id="pkg-details"
                        required
                        minLength={10}
                        rows={2}
                        value={pkgDetails}
                        onChange={(e) => setPkgDetails(e.target.value)}
                        placeholder={`Provide brief details regarding your business, products or goals for ${activePackage.title}...`}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 p-2 text-xs bg-slate-50/50 dark:bg-slate-800 focus:outline-none focus:border-[#0c244b]"
                      />
                    </div>

                    {/* Row 5: Image / Document Attachment with Live Preview */}
                    <div className="space-y-1">
                      <label className="block font-medium text-slate-700 dark:text-slate-300">
                        Attach Image or Document (Optional)
                      </label>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*,.pdf,.doc,.docx"
                        onChange={handleFileChange}
                        className="hidden"
                        id="pkg-file-upload"
                      />

                      {!attachmentFile ? (
                        <label
                          htmlFor="pkg-file-upload"
                          className="flex flex-col items-center justify-center p-2.5 sm:p-3 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl hover:border-[#0052cc] dark:hover:border-[#0052cc] bg-slate-50/60 dark:bg-slate-800/40 cursor-pointer transition-colors text-center group"
                        >
                          <div className="w-7 h-7 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#0052cc] flex items-center justify-center mb-0.5 group-hover:scale-105 transition-transform">
                            <Upload className="w-3.5 h-3.5" />
                          </div>
                          <span className="font-medium text-xs text-slate-700 dark:text-slate-200">
                            Click to upload image or project document (Max 10MB)
                          </span>
                          <span className="text-[10px] text-slate-400">
                            PNG, JPG, PDF, DOC
                          </span>
                        </label>
                      ) : (
                        <div className="p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 flex items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2.5 overflow-hidden">
                            {attachmentFile.isImage ? (
                              <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-emerald-300 shrink-0 bg-white">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={attachmentFile.base64}
                                  alt="Attachment preview"
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ) : (
                              <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                <ImageIcon className="w-4 h-4" />
                              </div>
                            )}
                            <div className="overflow-hidden">
                              <p className="font-medium text-xs text-slate-800 dark:text-slate-100 truncate">
                                {attachmentFile.name}
                              </p>
                              <p className="text-[10px] font-normal text-emerald-700 dark:text-emerald-400">
                                {attachmentFile.sizeFormatted} • Ready to send
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={removeAttachment}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 dark:hover:bg-red-950/50 transition cursor-pointer"
                            title="Remove attachment"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Row 6: Investment & Timeline (Optional) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-medium text-slate-700 dark:text-slate-300 mb-0.5">
                          Estimated Budget (Optional)
                        </label>
                        <select
                          value={pkgInvestment}
                          onChange={(e) => setPkgInvestment(e.target.value)}
                          className="w-full h-8 rounded-lg border border-slate-300 dark:border-slate-700 px-2 text-xs bg-slate-50/50 dark:bg-slate-800"
                        >
                          <option value="">-- Select range (optional) --</option>
                          {INVESTMENT_SIZES.map((size) => (
                            <option key={size} value={size}>
                              {size}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block font-medium text-slate-700 dark:text-slate-300 mb-0.5">
                          Timeline (Optional)
                        </label>
                        <select
                          value={pkgTimeline}
                          onChange={(e) => setPkgTimeline(e.target.value)}
                          className="w-full h-8 rounded-lg border border-slate-300 dark:border-slate-700 px-2 text-xs bg-slate-50/50 dark:bg-slate-800"
                        >
                          <option value="">-- Select timeline (optional) --</option>
                          {TIMELINES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Disclaimer Checkbox */}
                    <div className="flex items-start gap-2 pt-0.5">
                      <input
                        id="modal-disclaimer"
                        type="checkbox"
                        checked={pkgDisclaimer}
                        onChange={(e) => setPkgDisclaimer(e.target.checked)}
                        className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-[#0c244b]"
                        required
                      />
                      <label htmlFor="modal-disclaimer" className="text-[10px] font-normal text-slate-500 leading-snug">
                        I understand that submitting this application does not constitute a formal agreement and that final quotation, scope and terms will be confirmed following initial assessment.
                      </label>
                    </div>

                    {/* Action Buttons: Cancel and Submit side-by-side with realistic executive styling */}
                    <div className="flex items-center justify-end gap-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={closePackageCard}
                        className="w-auto px-4 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={pkgLoading}
                        aria-label="Submit Application"
                        className="flex-1 sm:flex-initial px-5 py-2 rounded-md bg-gradient-to-b from-[#aa7318] to-[#7c510e] hover:from-[#bd811d] hover:to-[#8e5c10] text-white font-medium text-xs tracking-wide border-t border-white/25 border-b border-[#543608] shadow-[0_1px_3px_rgba(124,81,14,0.25)] hover:shadow-[0_2px_6px_rgba(124,81,14,0.35)] active:translate-y-0.5 active:shadow-2xs transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {pkgLoading ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Submitting...</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5 text-white opacity-90" />
                            <span>Submit Application</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
