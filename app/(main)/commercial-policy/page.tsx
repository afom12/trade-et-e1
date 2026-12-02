import { Metadata } from "next";
import Link from "next/link";
import {
  ShieldCheck,
  FileText,
  Scale,
  Building2,
  Globe,
  Truck,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Mail,
  ChevronRight,
  Banknote,
  FileCheck2,
} from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";

export const metadata: Metadata = {
  title: "Commercial Trade Policy & Governance | TradeEthiopia",
  description:
    "Official commercial rules, supplier compliance standards, cross-border trade guidelines, Incoterms, and dispute resolution for TradeEthiopia.",
};

const policySections = [
  {
    id: "scope",
    number: "01",
    title: "Scope & Regulatory Framework",
    icon: Globe,
    summary:
      "TradeEthiopia operates as a multi-tier commercial gateway governing domestic wholesale (B2B), retail distribution, and cross-border Pan-African commerce aligned with Ethiopian commercial law and AfCFTA standards.",
    details: [
      "Applies to all registered buyers, verified suppliers, manufacturers, exporters, and logistics partners operating across the platform.",
      "Ensures transparent pricing, legal proforma invoices, and verifiable commercial contracts across domestic and international trade tracks.",
      "Complies with the National Bank of Ethiopia (NBE) foreign exchange regulations, the Ministry of Trade and Regional Integration (MoTRI), and African Continental Free Trade Area (AfCFTA) protocols.",
    ],
  },
  {
    id: "verification",
    number: "02",
    title: "Supplier Verification & Enterprise Standards",
    icon: Building2,
    summary:
      "Every merchant offering goods on TradeEthiopia undergoes rigorous multi-point verification before trade authorization is granted.",
    details: [
      "Mandatory verification of commercial registration, valid Tax Identification Number (TIN), and sector-specific export/import licenses.",
      "Physical facility audits and warehouse validations for Gold and Verified Manufacturer tiers.",
      "Zero-tolerance policy for counterfeit goods, unlicensed re-exports, or misrepresented product specifications. Violations trigger immediate account freeze and commercial reporting.",
    ],
  },
  {
    id: "quotations",
    number: "03",
    title: "Orders, Quotations & Incoterms 2020",
    icon: FileCheck2,
    summary:
      "All wholesale transactions and cross-border consignments must specify recognized international commercial terms (Incoterms 2020) and enforceable quotation bounds.",
    details: [
      "Recognized terms: EXW (Ex Works), FOB (Free on Board - Djibouti/Mombasa), CFR (Cost and Freight), and CIF (Cost, Insurance and Freight).",
      "Binding proforma quotes: Standard quotation offers remain price-locked for 14 calendar days upon issuance unless explicitly negotiated otherwise.",
      "Minimum Order Quantities (MOQ): Suppliers must honor published MOQs and provide tiered wholesale pricing tables for container and bulk consignments.",
    ],
  },
  {
    id: "payments",
    number: "04",
    title: "Payment Governance & Financial Settlement",
    icon: Banknote,
    summary:
      "Transparent financial protocols protect commercial integrity, prevent fraud, and comply with sovereign banking directives.",
    details: [
      "International Transactions: Facilitated through recognized commercial banking channels including Documentary Letters of Credit (LC), Cash Against Documents (CAD), and authorized Telegraphic Transfers (TT).",
      "Domestic Ethiopian Transactions: Settled through authorized national payment gateways and direct institutional banking partners in Ethiopian Birr (ETB).",
      "Payment Milestone Releases: For structured supply contracts, fund disbursement aligns with verifiable logistics milestones (bill of lading release, port inspection confirmation).",
    ],
  },
  {
    id: "inspection",
    number: "05",
    title: "Inspection & Quality Assurance",
    icon: ShieldCheck,
    summary:
      "Standardized quality control measures guarantee that delivered commodities conform to verified commercial descriptions and international standards.",
    details: [
      "Pre-Shipment Inspection (PSI): Buyers reserve the right to appoint accredited third-party inspectors (e.g. SGS, Bureau Veritas) prior to container sealing.",
      "Agricultural Products: Mandatory Phytosanitary Certificates and origin traceability certificates issued by accredited certification bodies.",
      "Industrial & Manufactured Goods: Must meet Ethiopian Standards Agency (ESA) or equivalent international ISO conformity documentation.",
    ],
  },
  {
    id: "logistics",
    number: "06",
    title: "Logistics, Customs & Port Clearance",
    icon: Truck,
    summary:
      "Clear accountability protocols govern cross-border freight transit, customs documentation, and dry port handling.",
    details: [
      "Primary Transit Corridors: Djibouti Corridor, Modjo Dry Port, Berbera Corridor, and Addis Ababa Bole International Cargo Terminal.",
      "Documentation Requirements: Commercial Invoice, Packing List, Bill of Lading / Air Waybill, Certificate of Origin, and Customs Declaration (Form E).",
      "Carrier Liability: Transit risk transfers precisely per the agreed Incoterms 2020 rule stated in the official purchase order.",
    ],
  },
  {
    id: "disputes",
    number: "07",
    title: "Commercial Dispute Resolution & Arbitration",
    icon: Scale,
    summary:
      "A structured 3-stage dispute resolution mechanism provides equitable relief and speedy resolution for trade discrepancies.",
    details: [
      "Stage 1 - Direct Platform Mediation: Parties submit inspection reports within 7 calendar days of goods arrival for platform-assisted resolution.",
      "Stage 2 - TradeEthiopia Technical Review: A dedicated trade audit panel evaluates shipping logs, laboratory results, and contract clauses to render a binding settlement proposal.",
      "Stage 3 - Institutional Arbitration: Unresolved claims escalate to the Addis Ababa Chamber of Commerce and Sectoral Associations (AACCSA) Arbitration Center.",
    ],
  },
  {
    id: "prohibited",
    number: "08",
    title: "Prohibited Goods & Fair Trade Conduct",
    icon: AlertCircle,
    summary:
      "Strict trade compliance prohibits hazardous, unauthorized, or non-compliant commodities across all platform marketplaces.",
    details: [
      "Strictly prohibited: Unregistered pharmaceuticals, weapons, endangered wildlife derivatives, counterfeit trademarks, and hazardous non-certified chemicals.",
      "Fair Pricing Practices: Anti-dumping and anti-price-gouging surveillance across essential agricultural commodities and industrial supplies.",
      "Sanctions & Anti-Money Laundering (AML): Full adherence to national and international compliance screenings.",
    ],
  },
];

export default function CommercialPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-6 sm:pt-8 pb-24 text-slate-900 dark:text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Breadcrumb Navigation */}
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Commercial Policy & Governance" },
          ]}
        />

        {/* Hero Section */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br from-white via-slate-50/80 to-emerald-50/40 dark:from-slate-900 dark:via-slate-900/90 dark:to-emerald-950/20 p-8 sm:p-12 shadow-xl shadow-slate-200/50 dark:shadow-none">
          <div className="relative z-10 max-w-4xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/80 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 text-xs font-semibold border border-emerald-300/60 dark:border-emerald-700/50 backdrop-blur-sm">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Official Trade Governance & Legal Framework
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Commercial Trade Policy
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl font-normal">
              The TradeEthiopia Commercial Trade Policy sets binding legal guidelines, supplier verification standards, payment protocols, and dispute mechanisms for buyers and suppliers operating across domestic wholesale and Pan-African trade corridors.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5 bg-white/80 dark:bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
                <FileText className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Version 2026.1
              </span>
              <span className="flex items-center gap-1.5 bg-white/80 dark:bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Incoterms 2020 Compliant
              </span>
              <span className="flex items-center gap-1.5 bg-white/80 dark:bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
                <Globe className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                AfCFTA Aligned
              </span>
            </div>
          </div>

          <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-12 opacity-5 pointer-events-none hidden lg:block">
            <Scale className="w-96 h-96 text-slate-900 dark:text-white" />
          </div>
        </div>

        {/* Content Layout */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Sticky Navigation Sidebar */}
          <aside
            data-testid="commercial-policy-sidebar"
            className="space-y-4 lg:sticky lg:top-28 lg:col-span-4 lg:space-y-6"
          >
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Policy Contents
                </span>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  8 Sections
                </span>
              </div>

              <nav className="space-y-1">
                {policySections.map((sec) => (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    className="group flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-all"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span className="font-mono text-[11px] text-slate-400 group-hover:text-emerald-500">
                        {sec.number}.
                      </span>
                      <span className="truncate">{sec.title}</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 text-emerald-600 dark:text-emerald-400 transition-all shrink-0" />
                  </a>
                ))}
              </nav>
            </div>

            {/* Compliance Help Desk Box */}
            <div className="rounded-2xl border border-emerald-200/70 dark:border-emerald-800/50 bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/40 dark:from-emerald-950/30 dark:via-slate-900 dark:to-slate-900 p-5 shadow-sm space-y-3.5">
              <div className="flex items-center gap-2.5 text-emerald-800 dark:text-emerald-300 font-semibold text-xs">
                <HelpCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Trade Governance Helpdesk
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-normal">
                Questions regarding export documentation, supplier verification, or commercial arbitration?
              </p>
              <div className="pt-1">
                <a
                  href="mailto:compliance@tradeethiopia.com"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  <Mail className="w-3.5 h-3.5" />
                  compliance@tradeethiopia.com
                </a>
              </div>
            </div>
          </aside>

          {/* Main Policy Clauses */}
          <main className="min-w-0 space-y-6 lg:col-span-8">
            {policySections.map((sec) => {
              const Icon = sec.icon;
              return (
                <section
                  key={sec.id}
                  id={sec.id}
                  className="scroll-mt-28 space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-colors hover:border-emerald-300/60 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-800/60 sm:scroll-mt-32 sm:p-8"
                >
                  <div className="flex items-center gap-3.5 pb-2">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400 tracking-wide uppercase">
                        Section {sec.number}
                      </span>
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                        {sec.title}
                      </h2>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium bg-slate-50 dark:bg-slate-950/60 p-3.5 rounded-xl border border-slate-100 dark:border-slate-800/60">
                    {sec.summary}
                  </p>

                  <div className="space-y-2.5 pt-1">
                    {sec.details.map((detail, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{detail}</span>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}

            {/* Bottom Call to Action Card */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-r from-slate-900 to-slate-800 text-white p-6 sm:p-8 shadow-md flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="space-y-1.5 text-center sm:text-left">
                <h3 className="text-base sm:text-lg font-bold">Ready to Conduct Verified Trade?</h3>
                <p className="text-xs text-slate-300 max-w-md">
                  Explore verified supplier catalogs, request custom quotations, or register your manufacturing enterprise today.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/b2b"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors shadow-sm"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  B2B Trade Hub
                </Link>
                <Link
                  href="/marketplace/africa/products"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-semibold transition-colors"
                >
                  <Globe className="w-3.5 h-3.5 text-emerald-400" />
                  Africa Marketplace
                </Link>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
