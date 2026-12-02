import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Building2, Search } from "lucide-react";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { AfricaShell } from "@/features/africa-trade/components/africa-shell";
import { SupplierCard } from "@/features/africa-trade/components/supplier-card";
import { AFRICA_TRADE_TITLE_SUFFIX } from "@/features/africa-trade/components/labels";
import { fieldStyles } from "@/features/africa-trade/components/ui";
import { ALL_AFRICAN_COUNTRIES, countryName, resolveAfricanCountryCode } from "@/features/africa-trade/data/countries";
import {
  AFRICA_SUPPLIER_SEARCH_MAX_LENGTH,
  searchAfricaSuppliers,
  type AfricaSupplierCard,
} from "@/features/africa-trade/server/suppliers";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function readParam(params: Record<string, string | string[] | undefined>, key: string): string | null {
  const value = params[key];
  const first = Array.isArray(value) ? value[0] : value;
  return typeof first === "string" && first.trim() ? first.trim() : null;
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const params = await searchParams;
  const country = resolveAfricanCountryCode(readParam(params, "country"));
  const heading = country ? `Verified suppliers in ${countryName(country)}` : "Verified African suppliers";
  return {
    title: `${heading} | ${AFRICA_TRADE_TITLE_SUFFIX}`,
    description: `${heading} with live listings on Africa Trade. Verification is carried out by TradeEthiopia.`,
    alternates: { canonical: country ? `/marketplace/africa/suppliers?country=${country}` : "/marketplace/africa/suppliers" },
    robots: readParam(params, "q") ? { index: false, follow: true } : undefined,
  };
}

export default async function AfricaTradeSuppliersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const country = resolveAfricanCountryCode(readParam(params, "country"));
  const search = readParam(params, "q")?.slice(0, AFRICA_SUPPLIER_SEARCH_MAX_LENGTH) ?? null;

  let result: { suppliers: AfricaSupplierCard[]; totalCount: number } | null = null;
  try {
    result = await searchAfricaSuppliers({ country, search, limit: 96 });
  } catch (error) {
    console.error("Africa Trade supplier directory failed:", error);
  }

  const heading = country ? `Verified suppliers in ${countryName(country)}` : "Verified African suppliers";

  return (
    <>
      <AfricaShell active="suppliers" crumbs={[{ label: "Suppliers" }]}>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-[1.75rem]">{heading}</h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Every company here passed TradeEthiopia&apos;s document verification and has live Africa Trade listings.
            Contact details are shared through the platform&apos;s supplier access rules; anyone can send an inquiry.
          </p>
        </div>

        <form action="/marketplace/africa/suppliers" method="get" role="search" className="mt-5 grid gap-2 rounded-2xl border border-[#edf0ee] bg-card p-3 dark:border-border sm:grid-cols-[minmax(0,1fr)_220px_auto]">
          <div className="relative">
            <label htmlFor="supplier-search" className="sr-only">Search suppliers by company name</label>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              id="supplier-search"
              name="q"
              type="search"
              defaultValue={search ?? ""}
              maxLength={AFRICA_SUPPLIER_SEARCH_MAX_LENGTH}
              placeholder="Search by company name"
              className={`${fieldStyles} h-10 pl-9`}
            />
          </div>
          <div>
            <label htmlFor="supplier-country" className="sr-only">Supplier country</label>
            <select id="supplier-country" name="country" defaultValue={country ?? ""} className={`${fieldStyles} h-10`}>
              <option value="">All countries</option>
              {ALL_AFRICAN_COUNTRIES.map((item) => (
                <option key={item.code} value={item.code}>{item.name}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="h-10 rounded-lg bg-africa px-5 text-sm font-semibold text-africa-foreground transition-colors hover:bg-[#0f3d27] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-africa focus-visible:ring-offset-2 dark:hover:bg-[#a6dc3c]">
            Find suppliers
          </button>
        </form>

        {result ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="text-muted-foreground" aria-live="polite">
              <span className="font-semibold text-foreground">{result.totalCount.toLocaleString("en")}</span> verified supplier
              {result.totalCount === 1 ? "" : "s"}
              {search ? <> matching “{search}”</> : null}
              {result.totalCount > result.suppliers.length ? ` · showing the first ${result.suppliers.length}` : null}
            </p>
            {search || country ? (
              <Link href="/marketplace/africa/suppliers" className="text-xs font-semibold text-muted-foreground hover:text-foreground hover:underline">
                Clear search
              </Link>
            ) : null}
          </div>
        ) : null}

        {!result ? (
          <p role="alert" className="mt-6 rounded-2xl border border-border bg-card p-8 text-center text-sm">
            The supplier directory could not be loaded right now. Please refresh in a moment.
          </p>
        ) : result.suppliers.length ? (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {result.suppliers.map((supplier) => (
              <li key={supplier.companyId}>
                <SupplierCard supplier={supplier} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-africa-soft text-africa-ink">
              <Building2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-4 text-base font-semibold">
              No verified suppliers{country ? ` in ${countryName(country)}` : ""}{search ? ` matching “${search}”` : ""} yet
            </p>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Browse products from all sellers, or post a request so suppliers can reach you.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link href="/marketplace/africa/products" className="inline-flex h-10 items-center rounded-lg border border-border bg-card px-4 text-sm font-semibold transition-colors hover:bg-muted">
                Browse products
              </Link>
              <Link href="/demands/new" className="inline-flex h-10 items-center rounded-lg bg-africa px-4 text-sm font-semibold text-africa-foreground transition-colors hover:bg-[#0f3d27] dark:hover:bg-[#a6dc3c]">
                Post a buyer RFQ
              </Link>
            </div>
          </div>
        )}

        <aside className="mt-10 flex flex-col items-start gap-3 rounded-2xl border border-africa-line bg-africa-soft p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-africa-ink" aria-hidden="true" />
            <div>
              <p className="font-semibold">Get your company listed</p>
              <p className="text-sm text-muted-foreground">Verified suppliers with live listings appear in this directory automatically.</p>
            </div>
          </div>
          <Link
            href="/marketplace/africa/products?sell=1&sell_market=africa_regional"
            className="inline-flex h-10 shrink-0 items-center rounded-lg bg-africa px-4 text-sm font-semibold text-africa-foreground transition-colors hover:bg-[#0f3d27] dark:hover:bg-[#a6dc3c]"
          >
            Register as a supplier
          </Link>
        </aside>
      </AfricaShell>
      <MarketplaceFooter />
    </>
  );
}
