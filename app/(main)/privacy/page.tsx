import { Metadata } from "next";
import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  Eye,
  Server,
  Key,
  Globe,
  CheckCircle2,
  HelpCircle,
  Mail,
  ChevronRight,
  Database,
  UserCheck,
  FileCheck,
} from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";

export const metadata: Metadata = {
  title: "Privacy & Data Governance Policy | TradeEthiopia",
  description:
    "Official Privacy Policy and Data Governance standards for TradeEthiopia, detailing enterprise KYC, encrypted communications, and data protection.",
};

const privacySections = [
  {
    id: "collection",
    number: "01",
    title: "Information We Collect",
    icon: Database,
    summary:
      "We collect enterprise and contact information necessary to authenticate business identities, process trade transactions, and maintain regulatory compliance.",
    details: [
      "Enterprise Identity: Company name, registered address, Commercial Registration Certificate, Tax Identification Number (TIN), and export/import accreditations.",
      "Representative Contact: Full name, business email, authorized phone / WhatsApp number, job title, and verified ID documents for account managers.",
      "Transaction Data: RFQ histories, Proforma invoices, shipping addresses, commercial contracts, and payment settlement confirmations.",
      "Technical Log Data: IP addresses, browser types, device identifiers, login timestamps, and security event logs.",
    ],
  },
  {
    id: "usage",
    number: "02",
    title: "How We Use Your Information",
    icon: Eye,
    summary:
      "Data utilization strictly supports verified B2B matchmaking, supply chain coordination, and regulatory compliance.",
    details: [
      "To verify corporate legitimacy and issue Gold / Verified Supplier trust badges.",
      "To facilitate direct communication and RFQ negotiations between buyers and verified exporters.",
      "To comply with sovereign tax, customs, and National Bank of Ethiopia foreign trade audit mandates.",
      "To detect, prevent, and investigate commercial fraud, unauthorized access, or counterfeit listings.",
    ],
  },
  {
    id: "sharing",
    number: "03",
    title: "Data Sharing & Third-Party Disclosure",
    icon: UserCheck,
    summary:
      "We do not sell enterprise or personal data. Information is disclosed only to authorized trade partners and regulatory bodies.",
    details: [
      "Counterparty Disclosure: Once an RFQ or commercial offer is accepted, necessary business contact data is shared with the trading counterparty to execute fulfillment.",
      "Logistics & Inspection Partners: Relevant consignment and address details are provided to appointed carriers, freight forwarders, and pre-shipment inspection agencies.",
      "Statutory Authorities: Data disclosed when required by court orders, customs declarations, or statutory law enforcement directives.",
    ],
  },
  {
    id: "security",
    number: "04",
    title: "Data Security & Infrastructure",
    icon: Lock,
    summary:
      "Enterprise-grade encryption and access controls safeguard confidential corporate and transactional data.",
    details: [
      "Transport Layer Security (TLS 1.3) encrypts all data in transit across our web and mobile applications.",
      "Database Encryption: Sensitive credentials and verification files are encrypted at rest using AES-256 standard.",
      "Role-Based Access Control (RBAC): Platform administrative access is restricted strictly to authorized compliance officers with mandatory multi-factor authentication (MFA).",
    ],
  },
  {
    id: "international",
    number: "05",
    title: "Cross-Border Data Transfers",
    icon: Globe,
    summary:
      "Governance protocols for Pan-African and international cross-border trade data flows under AfCFTA protocols.",
    details: [
      "When connecting buyers in Ethiopia with regional suppliers across Africa (e.g. Kenya, Nigeria, Ghana, Egypt, South Africa), data is transferred securely under standard contractual clauses.",
      "TradeEthiopia ensures that international cloud hosting providers comply with ISO/IEC 27001 and SOC 2 Type II information security certifications.",
    ],
  },
  {
    id: "retention",
    number: "06",
    title: "Data Retention & Storage Lifecycle",
    icon: Server,
    summary:
      "Structured data retention timelines align with commercial statutory audit rules and tax record mandates.",
    details: [
      "Commercial transaction records and customs filings are retained for a minimum of 10 years per statutory Ethiopian Commercial Code requirements.",
      "Inactive account logs and telemetry data are systematically archived and purged after 36 months of account dormancy.",
    ],
  },
  {
    id: "rights",
    number: "07",
    title: "Your Privacy Rights & Account Controls",
    icon: Key,
    summary:
      "Enterprise administrators maintain rights to inspect, rectify, export, or request deletion of account records.",
    details: [
      "Access & Portability: Request an export of your company's product catalogs, demand histories, and transaction ledgers.",
      "Rectification: Update or correct outdated business licenses, representative contacts, or banking details via the Dashboard.",
      "Account Closure: Request corporate account deactivation subject to the resolution of all pending purchase orders and statutory retention obligations.",
    ],
  },
  {
    id: "contact",
    number: "08",
    title: "Data Protection Officer & Inquiries",
    icon: ShieldCheck,
    summary:
      "Direct communication channel for data protection audits, privacy requests, and regulatory filings.",
    details: [
      "Email: privacy@tradeethiopia.com",
      "Office: TradeEthiopia Data Governance Office, Bole Sub-City, Addis Ababa, Ethiopia",
      "Response SLA: All formal data requests and privacy inquiries receive a response within 48 business hours.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-6 sm:pt-8 pb-24 text-slate-900 dark:text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Breadcrumb Navigation */}
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Privacy & Data Governance Policy" },
          ]}
        />

        {/* Hero Section */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br from-white via-slate-50/80 to-emerald-50/40 dark:from-slate-900 dark:via-slate-900/90 dark:to-emerald-950/20 p-8 sm:p-12 shadow-xl shadow-slate-200/50 dark:shadow-none">
          <div className="relative z-10 max-w-4xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/80 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 text-xs font-semibold border border-emerald-300/60 dark:border-emerald-700/50 backdrop-blur-sm">
              <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Information Security & Privacy Standards
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Privacy & Data Governance
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl font-normal">
              TradeEthiopia is committed to safeguarding confidential commercial data, enterprise identity documents, and cross-border transaction records with industry-leading encryption and governance standards.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5 bg-white/80 dark:bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                AES-256 Encrypted
              </span>
              <span className="flex items-center gap-1.5 bg-white/80 dark:bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Zero Commercial Data Resale
              </span>
              <span className="flex items-center gap-1.5 bg-white/80 dark:bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
                <Globe className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                AfCFTA Privacy Aligned
              </span>
            </div>
          </div>

          <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-12 opacity-5 pointer-events-none hidden lg:block">
            <Lock className="w-96 h-96 text-slate-900 dark:text-white" />
          </div>
        </div>

        {/* Content Layout */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Sticky Navigation Sidebar */}
          <aside
            data-testid="privacy-sidebar"
            className="space-y-4 lg:sticky lg:top-28 lg:col-span-4 lg:space-y-6"
          >
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Privacy Sections
                </span>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  8 Sections
                </span>
              </div>

              <nav className="space-y-1">
                {privacySections.map((sec) => (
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

            {/* Privacy Officer Help Desk Box */}
            <div className="rounded-2xl border border-emerald-200/70 dark:border-emerald-800/50 bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/40 dark:from-emerald-950/30 dark:via-slate-900 dark:to-slate-900 p-5 shadow-sm space-y-3.5">
              <div className="flex items-center gap-2.5 text-emerald-800 dark:text-emerald-300 font-semibold text-xs">
                <HelpCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Data Protection Officer
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-normal">
                For data export requests, security reports, or identity rectifications, contact our DPO desk.
              </p>
              <div className="pt-1">
                <a
                  href="mailto:privacy@tradeethiopia.com"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  <Mail className="w-3.5 h-3.5" />
                  privacy@tradeethiopia.com
                </a>
              </div>
            </div>
          </aside>

          {/* Main Privacy Sections */}
          <main className="min-w-0 space-y-6 lg:col-span-8">
            {privacySections.map((sec) => {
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

            {/* Navigation Card to Terms & Commercial Policy */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-r from-slate-900 to-slate-800 text-white p-6 sm:p-8 shadow-md flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="space-y-1.5 text-center sm:text-left">
                <h3 className="text-base sm:text-lg font-bold">Explore Our Governance Framework</h3>
                <p className="text-xs text-slate-300 max-w-md">
                  Review our complete Terms of Service and Commercial Trade Policy rules.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/terms"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors shadow-sm"
                >
                  <FileCheck className="w-3.5 h-3.5" />
                  Terms of Service
                </Link>
                <Link
                  href="/commercial-policy"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-semibold transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Commercial Policy
                </Link>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
