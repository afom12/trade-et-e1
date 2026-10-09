import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  ClipboardList,
  FileText,
  GraduationCap,
  Handshake,
  Info,
  Package,
  Plane,
  PlaneTakeoff,
  Search,
  Tag,
  Timer,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { AVIATION_CATEGORIES, AVIATION_HUB_IMAGE, AVIATION_NOTICE, type AviationCategorySlug } from "@/features/aviation/aviation-config";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";

export const metadata: Metadata = {
  title: "Aviation & Aircraft Business Hub | TradeEthiopia",
  description:
    "Connect with aircraft owners, lessors, airlines, buyers and aviation-service providers for sales, leasing, ACMI, charter, parts, training and partnership opportunities.",
};

const categoryIcons: Record<AviationCategorySlug, LucideIcon> = {
  sale: Tag,
  lease: Timer,
  acmi: PlaneTakeoff,
  charter: Plane,
  cargo: Package,
  parts: Wrench,
  training: GraduationCap,
  partnerships: Handshake,
};

const steps = [
  { icon: FileText, text: "Submit your requirement or listing with documents" },
  { icon: BadgeCheck, text: "Admin review – nothing is published until approved" },
  { icon: Users, text: "TradeEthiopia introduces buyer and seller" },
  { icon: Handshake, text: "Deal is completed offline – no online payment" },
] as const;

const actions = [
  { label: "Find Aircraft", href: "/aviation/listings", icon: Search, primary: true },
  { label: "Submit Aircraft Requirement", href: "/aviation/enquiry?type=requirement", icon: ClipboardList, primary: false },
  { label: "List an Opportunity", href: "/aviation/enquiry?type=listing", icon: PlaneTakeoff, primary: false },
] as const;

export default function AviationHubPage() {
  return (
    <main className="min-h-screen bg-slate-50">
      <section className="relative isolate overflow-hidden bg-[#081b3a] text-white">
        <Image src={AVIATION_HUB_IMAGE} alt="" fill priority className="-z-20 object-cover opacity-50" sizes="100vw" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#071a38] via-[#071a38]/85 to-[#071a38]/40" />
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 text-xs text-white/80 transition hover:text-white">
            <ArrowLeft className="size-3.5" aria-hidden="true" /> Business Hubs
          </Link>
          <p className="mt-5 text-xs font-medium uppercase tracking-[0.18em] text-blue-200">Business Hub · Sector</p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Aviation &amp; Aircraft</h1>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <section className="rounded-[18px] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <p className="max-w-3xl text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
            Connect with aircraft owners, lessors, airlines, buyers and aviation-service providers for sales, leasing,
            ACMI, charter, parts, training and partnership opportunities.
          </p>
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
            {actions.map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565C0] focus-visible:ring-offset-2 sm:w-auto sm:flex-1 ${
                  action.primary
                    ? "bg-[#1565C0] text-white shadow-sm hover:bg-[#0d47a1]"
                    : "border border-slate-200 bg-white text-[#0c244b] hover:border-[#1565C0] hover:text-[#1565C0]"
                }`}
              >
                <action.icon className="size-4" aria-hidden="true" />
                {action.label}
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="aviation-categories-heading">
          <h2 id="aviation-categories-heading" className="text-lg font-bold text-[#0c244b]">
            Categories
          </h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {AVIATION_CATEGORIES.map((category) => {
              const Icon = categoryIcons[category.slug];
              return (
                <li key={category.slug}>
                  <Link
                    href={`/aviation/listings?category=${category.slug}`}
                    className="group flex h-full min-h-[96px] flex-col justify-between gap-3 rounded-[18px] border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#1565C0]/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565C0]"
                  >
                    <span className="grid size-9 place-items-center rounded-xl bg-blue-50 text-[#1565C0]">
                      <Icon className="size-4.5" aria-hidden="true" />
                    </span>
                    <span className="text-[13px] font-semibold leading-snug text-[#0c244b] group-hover:text-[#1565C0] sm:text-sm">
                      {category.label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="aviation-how-heading" className="rounded-[18px] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 id="aviation-how-heading" className="text-lg font-bold text-[#0c244b]">
            How it works
          </h2>
          <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <li key={step.text} className="flex gap-3 rounded-xl bg-slate-50 p-3.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#0c244b] text-xs font-bold text-white">
                  {index + 1}
                </span>
                <p className="text-[13px] leading-5 text-slate-700">{step.text}</p>
              </li>
            ))}
          </ol>
          <Link
            href="/aviation/listings"
            className="mt-4 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[#1565C0] hover:underline"
          >
            Browse approved listings <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </section>

        <aside className="flex gap-3 rounded-[18px] border border-amber-200 bg-amber-50 p-4 text-[13px] leading-5 text-amber-950 sm:p-5">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{AVIATION_NOTICE}</p>
        </aside>
      </div>

      <MarketplaceFooter />
    </main>
  );
}
