import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ClipboardList, FileSearch, MessagesSquare, ShieldCheck, Store } from "lucide-react";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { AfricaShell } from "@/features/africa-trade/components/africa-shell";
import { ListingGrid } from "@/features/africa-trade/components/listing-card";
import { SearchAutocomplete } from "@/features/africa-trade/components/search-autocomplete";
import { SupplierCard } from "@/features/africa-trade/components/supplier-card";
import { AFRICA_TRADE_TITLE_SUFFIX, formatDate } from "@/features/africa-trade/components/labels";
import { CATEGORY_ICONS, CountryLabel, SectionHeader } from "@/features/africa-trade/components/ui";
import { AFRICA_TRADE_CATEGORIES } from "@/features/africa-trade/data/categories";
import { ALL_AFRICAN_COUNTRIES } from "@/features/africa-trade/data/countries";
import { parseAfricaCatalogQuery } from "@/features/africa-trade/lib/catalog-query";
import { searchAfricaListings } from "@/features/africa-trade/server/listings";
import { listAfricaSuppliers } from "@/features/africa-trade/server/suppliers";
import { listOpenAfricaRfqs } from "@/features/africa-trade/server/demands";
import { getAfricaTradeStats, type AfricaTradeStats } from "@/features/africa-trade/server/stats";

export const metadata: Metadata = {
  title: AFRICA_TRADE_TITLE_SUFFIX,
  description:
    "Source products from supplier companies across Africa. Send structured inquiries, compare quotations and respond to buyer RFQs on Africa Trade, powered by TradeEthiopia.",
  alternates: { canonical: "/marketplace/africa" },
};

export const revalidate = 60;

const FEATURED_COUNTRIES = ["et", "ke", "ng", "gh", "eg", "za", "tz", "ug", "ci", "ma", "rw", "sn"];
const QUICK_CATEGORIES = ["agriculture", "machinery", "textiles", "construction", "energy"];

async function settle<T>(promise: Promise<T>, fallback: T, label: string): Promise<{ value: T; failed: boolean }> {
  try {
    return { value: await promise, failed: false };
  } catch (error) {
    console.error(`Africa Trade overview: ${label} failed`, error);
    return { value: fallback, failed: true };
  }
}

function Hero({ stats }: { stats: AfricaTradeStats | null }) {
  const quick = AFRICA_TRADE_CATEGORIES.filter((category) => QUICK_CATEGORIES.includes(category.key));
  const figures = stats
    ? [
        { label: "Live listings", value: stats.listings },
        { label: "Verified suppliers", value: stats.verifiedSuppliers },
        { label: "Supplier countries", value: stats.countries },
        { label: "Open buyer RFQs", value: stats.openRfqs },
      ]
    : null;

  return (
    <section aria-labelledby="hero-heading" className="relative z-20 bg-africa-deep text-white">
      {/* Restrained brand texture: two soft shapes, no imagery claims. */}
      {/* Clipping lives on the decoration layer only, so the search suggestions can extend below the hero. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#144f33]/60 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-[#b8f249]/10 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-center lg:gap-12">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-africa-lime">Africa Trade · Powered by TradeEthiopia</p>
          <h1 id="hero-heading" className="mt-3 max-w-2xl text-3xl font-bold leading-[1.15] tracking-tight sm:text-4xl lg:text-[2.6rem]">
            Source products from supplier companies across Africa
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/70">
            Search listings from all 54 countries, send inquiries with quantity and trade terms, and compare the
            quotations suppliers send back.
          </p>
          <div className="mt-6 max-w-2xl">
            <SearchAutocomplete variant="hero" id="hero-search" placeholder="Search products, e.g. sesame, cocoa, solar pumps" />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-white/50">Popular:</span>
            {quick.map((category) => (
              <Link
                key={category.key}
                href={`/marketplace/africa/products?category=${category.key}`}
                className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-white/85 transition-colors hover:border-africa-lime/60 hover:text-white"
              >
                {category.label}
              </Link>
            ))}
          </div>
        </div>

        {figures ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50">Live on Africa Trade</p>
            <dl className="mt-4 grid grid-cols-2 gap-4">
              {figures.map((figure) => (
                <div key={figure.label} className="flex flex-col-reverse">
                  <dt className="mt-0.5 text-xs text-white/60">{figure.label}</dt>
                  <dd className="text-2xl font-bold tabular-nums text-white">{figure.value.toLocaleString("en")}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 grid gap-2 border-t border-white/10 pt-4">
              <Link href="/demands/new" className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-africa-lime text-sm font-semibold text-[#141d17] transition-opacity hover:opacity-90">
                Post a buyer RFQ <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/marketplace/africa/products?sell=1&sell_market=africa_regional"
                className="inline-flex h-10 items-center justify-center rounded-lg border border-white/20 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Sell on Africa Trade
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export default async function AfricaTradeHomePage() {
  const [stats, latest, suppliers, rfqs] = await Promise.all([
    settle(getAfricaTradeStats(), null, "stats"),
    settle(searchAfricaListings({ ...parseAfricaCatalogQuery({}), pageSize: 8 }), null, "listings"),
    settle(listAfricaSuppliers({ limit: 6 }), [], "suppliers"),
    settle(listOpenAfricaRfqs(4), [], "rfqs"),
  ]);
  const countryByCode = new Map(ALL_AFRICAN_COUNTRIES.map((country) => [country.code, country]));

  return (
    <>
      <AfricaShell active="home" fullBleedTop={<Hero stats={stats.value} />}>
        {/* Categories */}
        <section aria-labelledby="categories-heading" className="pt-4">
          <SectionHeader id="categories-heading" eyebrow="Discover" title="Browse by category" action={{ href: "/marketplace/africa/products", label: "All products" }} />
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {AFRICA_TRADE_CATEGORIES.map((category) => {
              const Icon = CATEGORY_ICONS[category.key];
              return (
                <li key={category.key}>
                  <Link
                    href={`/marketplace/africa/products?category=${category.key}`}
                    className="group flex h-full items-center gap-3 rounded-xl border border-[#edf0ee] bg-card p-3 transition-all hover:border-africa/30 hover:shadow-[0_8px_20px_-14px_rgba(17,24,28,0.3)] dark:border-border"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-africa-soft text-africa-ink transition-colors group-hover:bg-africa group-hover:text-africa-foreground">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="text-[13px] font-semibold leading-snug">{category.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Countries */}
        <section aria-labelledby="countries-heading" className="mt-10">
          <SectionHeader id="countries-heading" eyebrow="By origin" title="Source by supplier country" />
          <ul className="mt-4 flex flex-wrap gap-2">
            {FEATURED_COUNTRIES.map((code) => countryByCode.get(code)).filter(Boolean).map((country) => (
              <li key={country!.code}>
                <Link
                  href={`/marketplace/africa/products?country=${country!.code}`}
                  className="inline-flex h-9 items-center rounded-full border border-[#edf0ee] bg-card px-3.5 text-sm font-medium transition-colors hover:border-africa/40 hover:text-africa-ink dark:border-border"
                >
                  <CountryLabel code={country!.code} name={country!.name} />
                </Link>
              </li>
            ))}
            <li>
              <Link href="/marketplace/africa/products" className="inline-flex h-9 items-center gap-1 px-2 text-sm font-semibold text-africa-ink hover:underline">
                All 54 countries <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </li>
          </ul>
        </section>

        {/* Latest listings */}
        <section aria-labelledby="latest-heading" className="mt-12">
          <SectionHeader
            id="latest-heading"
            eyebrow="Marketplace"
            title="Latest listings"
            action={{ href: "/marketplace/africa/products", label: latest.value ? `View all ${latest.value.totalCount.toLocaleString("en")}` : "View all" }}
          />
          <div className="mt-4">
            {latest.failed ? (
              <p role="alert" className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
                Listings could not be loaded right now. Please refresh in a moment.
              </p>
            ) : latest.value && latest.value.listings.length ? (
              <ListingGrid listings={latest.value.listings} priorityCount={4} />
            ) : (
              <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                No listings are live yet. Suppliers with an Africa package can{" "}
                <Link href="/marketplace/africa/products?sell=1&sell_market=africa_regional" className="font-semibold text-africa-ink underline">publish their first listing</Link>.
              </p>
            )}
          </div>
        </section>

        {/* Suppliers */}
        <section aria-labelledby="suppliers-heading" className="mt-12">
          <SectionHeader
            id="suppliers-heading"
            eyebrow="Supplier directory"
            title="Verified suppliers on Africa Trade"
            description="Companies approved through TradeEthiopia's document verification that have live listings."
            action={{ href: "/marketplace/africa/suppliers", label: "All suppliers" }}
          />
          {suppliers.value.length ? (
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {suppliers.value.map((supplier) => (
                <li key={supplier.companyId}>
                  <SupplierCard supplier={supplier} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
              {suppliers.failed ? "Suppliers could not be loaded right now." : "No verified suppliers have live Africa Trade listings yet."}
            </p>
          )}
        </section>

        {/* Trade opportunities */}
        <section aria-labelledby="rfq-heading" className="mt-12 grid gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
          <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-africa-deep p-6 text-white">
            <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-africa-lime" />
            <div className="relative max-w-[75%]">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-africa-lime">Have a sourcing need?</p>
              <h2 id="rfq-heading" className="mt-2 text-xl font-bold leading-snug">Tell suppliers exactly what you want to buy</h2>
              <p className="mt-2 text-sm text-white/70">
                Post a request for quotation. Suppliers respond from the RFQ board, and your contact details are shared only
                with suppliers you accept.
              </p>
            </div>
            <Link href="/demands/new" className="relative mt-6 inline-flex h-10 w-fit items-center gap-1.5 rounded-lg bg-white px-4 text-sm font-semibold text-[#141d17] transition-colors hover:bg-africa-lime">
              Post a buyer RFQ <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="rounded-2xl border border-[#edf0ee] bg-card p-5 dark:border-border">
            <SectionHeader eyebrow="Trade opportunities" title="Open buyer RFQs" action={{ href: "/demands", label: "RFQ board" }} />
            {rfqs.value.length ? (
              <ul className="mt-4 divide-y divide-border">
                {rfqs.value.map((rfq) => (
                  <li key={rfq.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <Link href="/demands" className="line-clamp-1 font-semibold hover:text-africa-ink hover:underline">{rfq.title}</Link>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {rfq.quantity}
                        {rfq.destination ? ` · to ${rfq.destination}` : ""} · {rfq.buyerCompany ?? "Individual buyer"}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-3 text-xs text-muted-foreground">
                      <span>{rfq.responderCount} of {rfq.maxResponders} responses</span>
                      <span>Until {formatDate(rfq.expiresAt)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-4 flex flex-col items-start gap-2 rounded-xl bg-[#f7f9f8] p-5 text-sm dark:bg-muted">
                <p className="font-semibold">{rfqs.failed ? "RFQs could not be loaded right now." : "No open international RFQs right now."}</p>
                <p className="text-muted-foreground">New buyer requests appear here as soon as they are approved.</p>
              </div>
            )}
          </div>
        </section>

        {/* How it works */}
        <section aria-labelledby="how-heading" className="mt-12 rounded-2xl border border-[#edf0ee] bg-card p-5 dark:border-border sm:p-6">
          <SectionHeader id="how-heading" eyebrow="How it works" title="From search to signed deal" />
          <ol className="mt-5 grid gap-5 md:grid-cols-4">
            {[
              { icon: FileSearch, title: "Find a listing", body: "Filter by category, country, availability, price and verified suppliers." },
              { icon: MessagesSquare, title: "Send an inquiry", body: "Quantity, unit, Incoterm and destination go to the supplier's inbox — or the TradeEthiopia trade desk." },
              { icon: ClipboardList, title: "Compare quotations", body: "Suppliers reply in your messages with formal quotations you can compare side by side." },
              { icon: ShieldCheck, title: "Agree terms safely", body: "Confirm price, Incoterms, inspection and payment in writing. Africa Trade does not hold payments." },
            ].map((step, index) => (
              <li key={step.title} className="flex gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-africa-soft text-africa-ink">
                  <step.icon className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold">
                    <span className="text-muted-foreground">{index + 1}.</span> {step.title}
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-africa-line bg-africa-soft p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Store className="mt-0.5 h-5 w-5 shrink-0 text-africa-ink" aria-hidden="true" />
            <div>
              <p className="font-semibold">Supplying from Africa?</p>
              <p className="text-sm text-muted-foreground">Register your company, get verified, and list products for buyers across the continent.</p>
            </div>
          </div>
          <Link
            href="/marketplace/africa/products?sell=1&sell_market=africa_regional"
            className="inline-flex h-10 shrink-0 items-center rounded-lg bg-africa px-4 text-sm font-semibold text-africa-foreground transition-colors hover:bg-[#0f3d27] dark:hover:bg-[#a6dc3c]"
          >
            Start selling
          </Link>
        </section>
      </AfricaShell>
      <MarketplaceFooter />
    </>
  );
}
