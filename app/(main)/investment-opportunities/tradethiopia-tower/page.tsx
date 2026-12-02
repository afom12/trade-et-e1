import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import towerImageLoader from "@/features/tower/tower-image-loader";
import { TowerGallery } from "@/features/tower/tower-gallery";
import { Building2, BriefcaseBusiness, Check, ChevronRight, Globe2, Handshake, Hotel, Landmark, Leaf, MapPin, ShieldCheck, ShoppingBag, Sparkles, Utensils, Warehouse } from "lucide-react";
import { TowerEnquiryForm } from "@/features/tower/tower-enquiry-form";

export const metadata: Metadata = {
  title: "TradeEthiopia Tower | Proposed Investment Opportunity",
  description: "Explore the preliminary vision for the proposed TradeEthiopia Tower in Addis Ababa and register a confidential expression of interest.",
  robots: { index: false, follow: false, nocache: true },
  openGraph: { title: "TradeEthiopia Tower — Proposed Development", description: "A proposed mixed-use business and trade destination in Addis Ababa.", type: "website" },
};

const facilities = [
  [Landmark, "Corporate headquarters", "A flagship home for TradeEthiopia operations and partner organizations."],
  [BriefcaseBusiness, "Grade-A offices", "Flexible workspace concepts for Ethiopian and international enterprises."],
  [ShoppingBag, "Retail galleria", "A curated commercial destination for brands and premium services."],
  [Hotel, "Business hotel", "Hospitality designed around trade missions, delegations, and executives."],
  [Globe2, "International trade centre", "A convening point for exporters, investors, and market-entry partners."],
  [Warehouse, "Exhibition centre", "Adaptable space proposed for expos, launches, and sector showcases."],
  [Handshake, "Conference facilities", "Professional meeting, summit, and deal-making environments."],
  [Sparkles, "Innovation hub", "A proposed ecosystem for startups, technology, and business acceleration."],
  [Utensils, "Dining & hospitality", "Restaurants, cafés, and executive hospitality concepts."],
  [Building2, "Serviced residences", "Long-stay accommodation concepts for visiting professionals."],
  [Leaf, "Wellness & green space", "People-centred amenities and landscaped areas within the concept."],
  [ShieldCheck, "Integrated services", "Preliminary plans for secure access, parking, and smart building operations."],
] as const;

const opportunities = ["Equity investment", "Joint ventures", "Real estate development", "Project financing", "Leasing opportunities"];

export default function TowerPage() {
  return <main className="bg-white text-slate-800">
    <section className="relative isolate min-h-[720px] overflow-hidden bg-[#06162f] text-white">
      <Image loader={towerImageLoader} src="/media/tower/photo_2026-11-10_13-04-22.jpg" alt="Architectural proposal for TradeEthiopia Tower at dusk" fill priority sizes="100vw" className="object-cover object-[60%_center]" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#06162f]/95 via-[#06162f]/65 to-[#06162f]/10" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#06162f] via-transparent to-transparent" />
      <div className="relative mx-auto flex min-h-[720px] max-w-7xl items-center px-5 py-28 sm:px-8 lg:px-12">
        <div className="max-w-3xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d8b66b]/40 bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-[.2em] text-[#e8cc8f]"><MapPin className="size-4" /> Addis Ababa, Ethiopia</div>
          <p className="mb-3 text-sm font-semibold uppercase tracking-[.25em] text-[#d8b66b]">A proposed landmark for African trade</p>
          <h1 className="text-5xl font-semibold leading-[1.04] tracking-tight sm:text-6xl lg:text-7xl">TradeEthiopia<br/><span className="text-[#e1c27e]">Tower</span></h1>
          <p className="mt-7 max-w-2xl text-lg leading-8 text-slate-200">A preliminary vision for a world-class, mixed-use business destination connecting investment, commerce, innovation, and hospitality in Ethiopia’s capital.</p>
          <div className="mt-9 flex flex-wrap gap-3"><Link href="#enquire" className="rounded-xl bg-[#c8a45d] px-6 py-3.5 font-semibold text-[#071a35]">Register investor interest</Link><Link href="#film" className="rounded-xl border border-white/40 bg-white/10 px-6 py-3.5 font-semibold backdrop-blur">Watch the project film ↗</Link></div>
          <p className="mt-7 max-w-2xl border-l-2 border-[#c8a45d] pl-4 text-xs leading-5 text-slate-300">Proposed development. All concepts and preliminary details are subject to feasibility studies, financing, design development, regulatory approvals, and final management authorization.</p>
        </div>
      </div>
    </section>

    <nav aria-label="Tower page sections" className="flex flex-wrap justify-center gap-x-6 gap-y-3 border-b border-slate-200 bg-white px-5 py-5 text-sm font-medium text-[#071a35]">
      <a href="#overview">The vision</a><a href="#film">Project film</a><a href="#gallery">Architecture</a><a href="#enquire">Investor enquiry</a>
    </nav>

    <section id="film" className="scroll-mt-36 bg-[#071a35] px-5 py-14 text-white sm:px-8 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5"><div><Eyebrow light>The project film</Eyebrow><h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">See the vision come to life.</h2></div><p className="max-w-sm text-sm leading-6 text-slate-300">Take a closer look at the proposed tower, its architecture, and its place in the city.</p></div>
        <div className="overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl sm:rounded-3xl">
          <video controls playsInline preload="none" poster="/media/tower/optimized/photo_2026-11-10_13-04-29-800.webp" aria-label="TradeEthiopia Tower architectural proposal film" className="aspect-video max-h-[75vh] w-full object-contain">
            <source src="/media/tower/tower-film.mp4" type="video/mp4" />
            Your browser does not support embedded video. <a href="/media/tower/tower-film.mp4">Open the project film</a>.
          </video>
        </div>
        <p className="mt-4 text-xs text-slate-400">Architectural visualization · Proposed development · Use the player controls for sound and full-screen viewing.</p>
      </div>
    </section>

    <section id="overview" className="mx-auto grid max-w-7xl gap-14 px-5 py-24 sm:px-8 lg:grid-cols-[1.05fr_.95fr] lg:px-12">
      <div><Eyebrow>Project overview</Eyebrow><h2 className="mt-4 text-4xl font-semibold tracking-tight text-[#071a35]">A platform for commerce, connection, and long-term value</h2><p className="mt-6 leading-7 text-slate-600">TradeEthiopia Tower is envisioned as a premium mixed-use development that brings the company’s digital trade ecosystem into a physical destination. The concept is intended to support cross-border business, investment facilitation, exhibitions, hospitality, and modern workplaces.</p><p className="mt-4 leading-7 text-slate-600">The project is currently at an early proposal and partner-engagement stage. Site, scale, design, delivery model, programme, and commercial structure remain preliminary and will be confirmed only through professional studies and the required approvals.</p></div>
      <div className="grid gap-3 sm:grid-cols-2">{[["Location","Addis Ababa (proposed)"],["Asset class","Mixed-use commercial"],["Development stage","Pre-feasibility / concept"],["Participation","Expressions of interest"]].map(([a,b])=><div key={a} className="rounded-2xl border border-slate-200 bg-slate-50 p-5"><p className="text-xs font-semibold uppercase tracking-wider text-[#a77d2e]">{a}</p><p className="mt-2 font-semibold text-[#071a35]">{b}</p></div>)}</div>
    </section>

    <section className="bg-[#f5f7f9] py-24"><div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12"><div className="max-w-2xl"><Eyebrow>Proposed facilities</Eyebrow><h2 className="mt-4 text-4xl font-semibold text-[#071a35]">One integrated destination</h2><p className="mt-4 text-slate-600">The following components are preliminary concepts, not final specifications.</p></div><div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{facilities.map(([Icon,title,copy])=><article key={title} className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-[#c8a45d] hover:shadow-xl"><div className="flex size-11 items-center justify-center rounded-xl bg-[#071a35] text-[#d8b66b]"><Icon className="size-5"/></div><h3 className="mt-5 text-lg font-semibold text-[#071a35]">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{copy}</p></article>)}</div></div></section>

    <section className="bg-[#071a35] py-24 text-white"><div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12"><Eyebrow light>Investment pathways</Eyebrow><div className="mt-5 grid gap-12 lg:grid-cols-2"><div><h2 className="text-4xl font-semibold">Explore a role in the project’s development</h2><p className="mt-5 leading-7 text-slate-300">TradeEthiopia is inviting non-binding expressions of interest from qualified investors, developers, financiers, operators, and prospective anchor tenants.</p></div><div className="grid gap-3">{opportunities.map(item=><div key={item} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4"><Check className="size-5 text-[#d8b66b]"/><span className="font-medium">{item}</span><ChevronRight className="ml-auto size-4 text-slate-500"/></div>)}</div></div></div></section>

    <TowerGallery />

    <section id="enquire" className="bg-[#f5f7f9] py-24"><div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[.8fr_1.2fr] lg:px-12"><div><Eyebrow>Investor enquiry</Eyebrow><h2 className="mt-4 text-4xl font-semibold text-[#071a35]">Start a confidential conversation</h2><p className="mt-5 leading-7 text-slate-600">Share your organization’s interest. This form is for early, non-binding engagement and does not constitute an offer of securities or a commitment by either party.</p><div className="mt-8 rounded-2xl border border-[#c8a45d]/40 bg-[#fffaf0] p-5 text-sm leading-6 text-slate-700"><strong>Important:</strong> No investment return, financial forecast, project valuation, or completion date is being offered or guaranteed on this page.</div></div><div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl sm:p-9"><TowerEnquiryForm/></div></div></section>
  </main>;
}

function Eyebrow({ children, light=false }: { children: React.ReactNode; light?: boolean }) { return <p className={`text-xs font-bold uppercase tracking-[.22em] ${light ? "text-[#e1c27e]" : "text-[#a77d2e]"}`}>{children}</p>; }
