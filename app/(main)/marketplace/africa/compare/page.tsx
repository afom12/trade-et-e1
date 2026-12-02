import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, GitCompareArrows } from "lucide-react";
import { AfricaShell } from "@/features/africa-trade/components/africa-shell";
import { CompareClearButton, CompareRemoveButton } from "@/features/africa-trade/components/compare-remove";
import { AFRICA_TRADE_TITLE_SUFFIX, AVAILABILITY_LABELS } from "@/features/africa-trade/components/labels";
import { ProductImage } from "@/features/africa-trade/components/product-image";
import { sampleImageFor } from "@/features/africa-trade/lib/sample-image";
import { CountryLabel } from "@/features/africa-trade/components/ui";
import { describePrice } from "@/features/africa-trade/lib/money";
import { COMPARE_LIMIT } from "@/features/africa-trade/lib/compare-config";
import { getAfricaListing } from "@/features/africa-trade/server/listings";
import type { AfricaListingDetail } from "@/features/africa-trade/types";

export const metadata: Metadata = {
  title: `Compare products | ${AFRICA_TRADE_TITLE_SUFFIX}`,
  robots: { index: false, follow: true },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** `items=catalog:id,seller:id` → validated refs (max 4, no duplicates). */
function parseItems(raw: string | string[] | undefined): Array<{ key: string; id: string }> {
  const text = Array.isArray(raw) ? raw[0] : raw;
  const seen = new Set<string>();
  const refs: Array<{ key: string; id: string }> = [];
  for (const part of (text ?? "").split(",")) {
    const match = /^(catalog|seller):([A-Za-z0-9_-]{1,64})$/.exec(part.trim());
    if (!match || seen.has(match[0])) continue;
    seen.add(match[0]);
    refs.push({ key: match[0], id: match[2] });
    if (refs.length === COMPARE_LIMIT) break;
  }
  return refs;
}

const NOT_STATED = <span className="text-xs font-medium text-slate-400">Not stated</span>;

export default async function AfricaComparePage({ searchParams }: { searchParams: SearchParams }) {
  const refs = parseItems((await searchParams).items);
  const loaded = await Promise.all(
    refs.map(async (ref) => ({ ref, listing: await getAfricaListing(ref.id).catch(() => null) })),
  );
  // Only publicly visible listings can be compared; anything else is dropped.
  const items = loaded.filter((item): item is { ref: { key: string; id: string }; listing: AfricaListingDetail } => Boolean(item.listing));

  // "Lowest price" only between real amounts in the same currency.
  const priced = items.filter((item) => item.listing.price.amountMinor != null && item.listing.price.currency);
  const currencies = new Set(priced.map((item) => item.listing.price.currency));
  const lowestKey =
    priced.length >= 2 && currencies.size === 1
      ? priced.reduce((low, item) => ((item.listing.price.amountMinor ?? 0) < (low.listing.price.amountMinor ?? 0) ? item : low)).ref.key
      : null;

  const hrefWithout = (key: string) => {
    const rest = items.filter((item) => item.ref.key !== key).map((item) => item.ref.key);
    return rest.length ? `/marketplace/africa/compare?items=${encodeURIComponent(rest.join(","))}` : "/marketplace/africa/products";
  };

  const rows: Array<{ label: string; render: (listing: AfricaListingDetail) => React.ReactNode }> = [
    {
      label: "Price",
      render: (listing) => <span className="font-black text-[#15803d]">{describePrice(listing.price)}</span>,
    },
    { label: "Minimum order", render: (listing) => listing.moq ?? NOT_STATED },
    { label: "Pricing unit", render: (listing) => listing.price.unit ?? NOT_STATED },
    { label: "Availability", render: (listing) => (listing.availability ? AVAILABILITY_LABELS[listing.availability] : NOT_STATED) },
    {
      label: "Supplier",
      render: (listing) =>
        listing.isSample ? (
          <span className="text-xs text-slate-500">Sample listing · not from a registered supplier</span>
        ) : listing.supplier ? (
          <span className="flex flex-col gap-0.5">
            <Link href={listing.supplier.profileUrl} className="font-semibold hover:text-[#15803d] hover:underline">{listing.supplier.displayName}</Link>
            {listing.supplier.verified ? (
              <span className="flex items-center gap-1 text-[11px] font-bold text-[#15803d]">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> Verified supplier
              </span>
            ) : (
              <span className="text-[11px] text-slate-500">Not yet verified</span>
            )}
          </span>
        ) : (
          <span className="text-xs text-slate-500">{listing.sellerLabel ? `${listing.sellerLabel} · ` : ""}via trade desk</span>
        ),
    },
    { label: "Country of origin", render: (listing) => (listing.countryCode ? <CountryLabel code={listing.countryCode} name={listing.countryName} /> : NOT_STATED) },
    { label: "Category", render: (listing) => listing.categoryLabel },
    { label: "Lead time", render: (listing) => (listing.leadTimeDays ? `${listing.leadTimeDays} days` : NOT_STATED) },
    { label: "Supply capacity", render: (listing) => listing.supplyCapacity ?? NOT_STATED },
    { label: "Grade / quality", render: (listing) => listing.quality ?? NOT_STATED },
    { label: "Packaging", render: (listing) => listing.packaging ?? NOT_STATED },
    { label: "Incoterms", render: (listing) => (listing.incoterms.length ? listing.incoterms.join(", ") : NOT_STATED) },
    { label: "Port / location", render: (listing) => listing.loadingPort ?? NOT_STATED },
    { label: "HS code", render: (listing) => listing.hsCode ?? NOT_STATED },
    { label: "Samples", render: (listing) => (listing.samplesAvailable == null ? NOT_STATED : listing.samplesAvailable ? "Available" : "Not available") },
    {
      label: "Certifications",
      render: (listing) =>
        listing.certifications.length ? (
          <ul className="space-y-0.5">
            {listing.certifications.map((cert) => (
              <li key={cert.name} className="text-xs">
                {cert.name} <span className="text-slate-400">({cert.status === "VERIFIED" ? "checked" : "supplier-declared"})</span>
              </li>
            ))}
          </ul>
        ) : (
          NOT_STATED
        ),
    },
  ];

  return (
    <AfricaShell active="products" crumbs={[{ label: "Products", href: "/marketplace/africa/products" }, { label: "Compare" }]}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight">
            <GitCompareArrows className="h-6 w-6 text-[#15803d]" aria-hidden="true" /> Compare products
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Side by side, exactly as each seller states it. Missing details are marked “Not stated”, never filled in.
          </p>
        </div>
        {items.length ? <CompareClearButton /> : null}
      </div>

      {items.length < 2 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center dark:border-border dark:bg-card">
          <p className="font-black">Choose at least two products to compare</p>
          <p className="mt-1 text-sm text-slate-500">Use the “Compare” button on product cards or product pages (up to {COMPARE_LIMIT}).</p>
          <Link href="/marketplace/africa/products" className="mt-5 inline-flex h-10 items-center rounded-xl bg-[#15803d] px-5 text-sm font-bold text-white hover:bg-[#166534]">
            Browse products
          </Link>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-2xs dark:border-border dark:bg-card">
          <table className="w-full min-w-[640px] table-fixed border-collapse text-sm">
            <caption className="sr-only">Comparison of {items.length} products</caption>
            <thead>
              <tr>
                <th scope="col" className="w-40 border-b border-slate-100 p-3 text-left align-bottom text-[11px] font-black uppercase tracking-wider text-slate-400 dark:border-border">
                  Product
                </th>
                {items.map(({ ref, listing }) => (
                  <th key={ref.key} scope="col" className="border-b border-l border-slate-100 p-3 text-left align-top font-normal dark:border-border">
                    <div className="relative mb-2 aspect-[4/3] w-full max-w-[240px] overflow-hidden rounded-xl bg-slate-50 dark:bg-muted">
                      <ProductImage src={listing.image} sample={sampleImageFor(listing.title, listing.categoryKey)} sampleBadgeClassName="left-2 top-2" alt="" sizes="240px" />
                      <CompareRemoveButton itemKey={ref.key} nextHref={hrefWithout(ref.key)} title={listing.title} />
                      {lowestKey === ref.key ? (
                        <span className="absolute bottom-2 left-2 rounded-md bg-[#15803d] px-2 py-0.5 text-[10px] font-black text-white">Lowest price</span>
                      ) : null}
                    </div>
                    <Link href={listing.href} className="line-clamp-2 font-black leading-snug hover:text-[#15803d]">{listing.title}</Link>
                    <Link href={`${listing.href}#inquiry`} className="mt-2 inline-flex h-8 items-center rounded-lg bg-[#15803d] px-3 text-xs font-black text-white hover:bg-[#166534]">
                      Inquire
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="even:bg-slate-50/60 dark:even:bg-muted/30">
                  <th scope="row" className="p-3 text-left text-xs font-bold text-slate-500">{row.label}</th>
                  {items.map(({ ref, listing }) => (
                    <td key={ref.key} className="border-l border-slate-100 p-3 align-top dark:border-border">{row.render(listing)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {currencies.size > 1 ? (
        <p className="mt-3 text-xs text-slate-500">These products are priced in different currencies, so no lowest price is highlighted (prices are never converted).</p>
      ) : null}
    </AfricaShell>
  );
}
