import { Metadata } from "next";
import Link from "next/link";
import {
  FileText,
  ShieldCheck,
  Scale,
  Building2,
  Globe,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Mail,
  ChevronRight,
  Lock,
  FileCheck2,
  Users,
} from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";

export const metadata: Metadata = {
  title: "Terms of Service & Cross-Border Trade | TradeEthiopia",
  description:
    "Official Terms of Service and Cross-Border Trade Agreement governing access, transactions, and merchant obligations on TradeEthiopia.",
};

const termsSections = [
  {
    id: "acceptance",
    number: "01",
    title: "Acceptance of Terms & Eligibility",
    icon: FileText,
    summary:
      "By registering, browsing, or executing transactions on TradeEthiopia, you agree to be bound by these Terms of Service and applicable international trade laws.",
    details: [
      "Access is granted exclusively to legally recognized corporate entities, registered business owners, licensed traders, and individuals aged 18 and above.",
      "Users warrant that all registration credentials, business licenses, and tax numbers provided are accurate, active, and legally valid under their sovereign jurisdiction.",
      "TradeEthiopia reserves the right to suspend or terminate accounts that provide falsified corporate data or violate commercial compliance rules.",
    ],
  },
  {
    id: "accounts",
    number: "02",
    title: "User Accounts & Enterprise Verification",
    icon: Users,
    summary:
      "Account security, verified profiles, and role-based permissions ensure trust across buyers, suppliers, and logistics partners.",
    details: [
      "Enterprise accounts must designate authorized corporate representatives with legal authority to enter binding purchase orders and sales contracts.",
      "Account holders are solely responsible for maintaining credential confidentiality and all activities conducted through their credentials.",
      "Supplier verification tiers (Verified Supplier, Gold Manufacturer) require physical facility inspections and statutory documentation audits.",
    ],
  },
  {
    id: "orders",
    number: "03",
    title: "Commercial Orders & Binding Contracts",
    icon: FileCheck2,
    summary:
      "Clear rules define the formation, acceptance, and legal enforceability of wholesale purchase orders and export consignments.",
    details: [
      "A binding contract forms once a supplier confirms an issued Request for Quotation (RFQ) or counter-signs a formal Proforma Invoice.",
      "Incoterms 2020 rules (FOB, CIF, CFR, EXW) stated in the confirmed purchase order dictate delivery obligations, carrier bookings, and risk transfer points.",
      "Modifications to confirmed orders require mutual written agreement submitted through official platform communication channels.",
    ],
  },
  {
    id: "payments",
    number: "04",
    title: "Pricing, Invoicing & Settlement Rules",
    icon: Scale,
    summary:
      "Transparent pricing schedules, lawful currency settlements, and strict financial compliance protect market integrity.",
    details: [
      "All commercial prices must explicitly state currency (ETB, USD, EUR) and include applicable taxes, tariffs, or freight charges as agreed.",
      "Settlement channels include authorized institutional banking mechanisms, Documentary Letters of Credit (LC), Cash Against Documents (CAD), and authorized national payment gateways.",
      "TradeEthiopia strictly adheres to National Bank of Ethiopia foreign exchange directives and international trade finance governance.",
    ],
  },
  {
    id: "ip",
    number: "05",
    title: "Intellectual Property & Content Rights",
    icon: Lock,
    summary:
      "Protection of registered trademarks, product photography, catalog data, and technical specifications.",
    details: [
      "Suppliers warrant that all listed product images, trademarks, certifications, and technical descriptions do not infringe third-party intellectual property.",
      "TradeEthiopia owns all platform software, user interface designs, aggregated trade data, and proprietary matchmaking algorithms.",
      "Notice and Takedown: Verified IP holders may report trademark or patent infringements for immediate investigation and listing removal.",
    ],
  },
  {
    id: "liability",
    number: "06",
    title: "Limitation of Liability & Trade Disclaimers",
    icon: AlertCircle,
    summary:
      "Clear distribution of commercial liabilities between platform infrastructure, buyers, sellers, and third-party logistics providers.",
    details: [
      "TradeEthiopia operates as a trade facilitation platform and is not a direct merchant, carrier, or customs clearing agency for third-party transactions.",
      "In no event shall TradeEthiopia be liable for indirect, consequential, or operational losses arising from transport delays or customs clearance hold-ups by sovereign port authorities.",
      "Platform liability for technical service outages is strictly capped at the subscription fees paid by the enterprise during the preceding three-month period.",
    ],
  },
  {
    id: "law",
    number: "07",
    title: "Governing Law & Dispute Jurisdiction",
    icon: Building2,
    summary:
      "Binding dispute escalation, institutional mediation, and legal jurisdiction under Ethiopian Commercial Law.",
    details: [
      "These Terms of Service are governed by and construed in accordance with the laws of the Federal Democratic Republic of Ethiopia and AfCFTA trade protocols.",
      "Any commercial dispute arising out of platform transactions shall first undergo 14-day technical mediation through the TradeEthiopia Trade Governance Desk.",
      "Unresolved claims shall be submitted to binding arbitration before the Addis Ababa Chamber of Commerce and Sectoral Associations (AACCSA) Arbitration Center.",
    ],
  },
  {
    id: "termination",
    number: "08",
    title: "Modifications & Service Termination",
    icon: ShieldCheck,
    summary:
      "Policy versioning, notice periods for material changes, and account termination procedures.",
    details: [
      "TradeEthiopia reserves the right to update these terms to reflect changes in trade legislation, technology, or platform functionality.",
      "Active members will receive notification of material revisions at least 15 calendar days prior to effective enforcement.",
      "Continued platform utilization following published revisions constitutes full acceptance of the amended terms.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-6 sm:pt-8 pb-24 text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-7xl space-y-6 px-4 sm:space-y-10 sm:px-6 lg:px-8">
        {/* Breadcrumb Navigation */}
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Terms of Service & Trade Agreement" },
          ]}
        />

        {/* Hero Section */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br from-white via-slate-50/80 to-emerald-50/40 dark:from-slate-900 dark:via-slate-900/90 dark:to-emerald-950/20 p-8 sm:p-12 shadow-xl shadow-slate-200/50 dark:shadow-none">
          <div className="relative z-10 max-w-4xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/80 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 text-xs font-semibold border border-emerald-300/60 dark:border-emerald-700/50 backdrop-blur-sm">
              <Scale className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Legal Terms & User Agreement
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Terms of Service & Trade
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl font-normal">
              These Terms of Service govern your access to the TradeEthiopia platform, wholesale marketplaces, RFQ systems, and enterprise services. Please review these contractual obligations carefully.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5 bg-white/80 dark:bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
                <FileText className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Updated: 2026
              </span>
              <span className="flex items-center gap-1.5 bg-white/80 dark:bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Legally Enforceable
              </span>
              <span className="flex items-center gap-1.5 bg-white/80 dark:bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
                <Globe className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Cross-Border Compliant
              </span>
            </div>
          </div>

          <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-12 opacity-5 pointer-events-none hidden lg:block">
            <FileText className="w-96 h-96 text-slate-900 dark:text-white" />
          </div>
        </div>

        {/* Content Layout */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Sticky Navigation Sidebar */}
          <aside
            data-testid="terms-sidebar"
            className="space-y-4 lg:sticky lg:top-28 lg:col-span-4 lg:space-y-6"
          >
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Agreement Index
                </span>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  8 Sections
                </span>
              </div>

              <nav className="space-y-1">
                {termsSections.map((sec) => (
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

            {/* Legal Help Desk Box */}
            <div className="rounded-2xl border border-emerald-200/70 dark:border-emerald-800/50 bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/40 dark:from-emerald-950/30 dark:via-slate-900 dark:to-slate-900 p-5 shadow-sm space-y-3.5">
              <div className="flex items-center gap-2.5 text-emerald-800 dark:text-emerald-300 font-semibold text-xs">
                <HelpCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Legal Affairs & Compliance
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-normal">
                For contract inquiries, regulatory audits, or corporate agreements, reach our legal counsel.
              </p>
              <div className="pt-1">
                <a
                  href="mailto:legal@tradeethiopia.com"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  <Mail className="w-3.5 h-3.5" />
                  legal@tradeethiopia.com
                </a>
              </div>
            </div>
          </aside>

          {/* Main Terms Sections */}
          <main className="min-w-0 space-y-6 lg:col-span-8">
            {termsSections.map((sec) => {
              const Icon = sec.icon;
              return (
                <section
                  key={sec.id}
                  id={sec.id}
                  className="scroll-mt-28 space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-colors hover:border-emerald-300/60 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-800/60 sm:scroll-mt-32 sm:p-8"
                >
                  <div className="flex items-start gap-3 pb-2 sm:items-center sm:gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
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

            {/* Navigation Card to Commercial Policy */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-r from-slate-900 to-slate-800 text-white p-6 sm:p-8 shadow-md flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="space-y-1.5 text-center sm:text-left">
                <h3 className="text-base sm:text-lg font-bold">Need Commercial Policy Details?</h3>
                <p className="text-xs text-slate-300 max-w-md">
                  View operational trade rules, Incoterms specifications, and quality inspection guidelines.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/commercial-policy"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors shadow-sm"
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  Commercial Policy
                </Link>
                <Link
                  href="/privacy"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-semibold transition-colors"
                >
                  <Lock className="w-3.5 h-3.5 text-emerald-400" />
                  Privacy Policy
                </Link>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
