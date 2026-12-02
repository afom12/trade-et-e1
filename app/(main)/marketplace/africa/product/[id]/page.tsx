import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Clock, Info, MessageSquareText, Package, ShieldCheck, Ship, Store } from "lucide-react";
import { SaveProductButton } from "@/features/buyer-dashboard/components/save-product-button";
import { AfricaShell } from "@/features/africa-trade/components/africa-shell";
import { ContactPanel } from "@/features/africa-trade/components/contact-panel";
import { ListingCard } from "@/features/africa-trade/components/listing-card";
import { Carousel } from "@/features/africa-trade/components/carousel";
import { CompareToggle, CompareTray } from "@/features/africa-trade/components/compare";
import { RecentlyViewed, RecordRecentlyViewed } from "@/features/africa-trade/components/recently-viewed";
import { ProductGallery } from "@/features/africa-trade/components/product-gallery";
import { AFRICA_TRADE_TITLE_SUFFIX, AVAILABILITY_LABELS, formatDate } from "@/features/africa-trade/components/labels";
import { CountryLabel, SupplierAvatar, VerificationBadge } from "@/features/africa-trade/components/ui";
import { describePrice, formatMinor } from "@/features/africa-trade/lib/money";
import { buildListingJsonLd } from "@/features/africa-trade/lib/structured-data";
import { toListingSnapshot } from "@/features/africa-trade/lib/snapshot";
import { sampleImageFor } from "@/features/africa-trade/lib/sample-image";
import { TRADE_DESK_WHATSAPP_DISPLAY } from "@/features/africa-trade/lib/whatsapp";
import { WhatsAppButton, WhatsAppIcon } from "@/features/africa-trade/components/whatsapp-button";
import { ReportListing } from "@/features/africa-trade/components/report-listing";
import { getAfricaListing, getListingRecommendations } from "@/features/africa-trade/server/listings";
import type { AfricaListingCard, AfricaListingDetail } from "@/features/africa-trade/types";

/** Fixed-width card slots for the recommendation carousels. */
function CarouselCards({ listings }: { listings: AfricaListingCard[] }) {
  return (
    <>
      {listings.map((item) => (
        <div key={`${item.source}-${item.id}`} className="w-[46%] shrink-0 snap-start sm:w-[230px]">
          <ListingCard listing={item} />
        </div>
      ))}
    </>
  );
}

export const revalidate = 60;

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const listing = await getAfricaListing(id).catch(() => null);
  if (!listing) return { title: `Listing not available | ${AFRICA_TRADE_TITLE_SUFFIX}`, robots: { index: false } };
  const description =
    listing.description?.slice(0, 155) ??
    `${listing.title} from a supplier in ${listing.countryName}. Send an inquiry on Africa Trade.`;
  return {
    title: `${listing.title} | ${AFRICA_TRADE_TITLE_SUFFIX}`,
    description,
    alternates: { canonical: listing.href },
    // Sample listings are shown to visitors but kept out of search engines.
    ...(listing.isSample ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: listing.title,
      description,
      type: "website",
      ...(listing.media[0] ? { images: [{ url: listing.media[0] }] } : {}),
    },
  };
}

/** Specification rows: only facts the listing states, in a fixed order. */
function specRows(listing: AfricaListingDetail): Array<[string, React.ReactNode]> {
  const rows: Array<[string, React.ReactNode]> = [
    ["Category", listing.categoryLabel],
    ["Country of origin", listing.countryName],
  ];
  if (listing.moq) rows.push(["Minimum order", listing.moq]);
  if (listing.price.unit) rows.push(["Pricing unit", listing.price.unit]);
  if (listing.availability) rows.push(["Availability", AVAILABILITY_LABELS[listing.availability]]);
  if (listing.leadTimeDays) rows.push(["Lead time", `${listing.leadTimeDays} day${listing.leadTimeDays === 1 ? "" : "s"}`]);
  if (listing.supplyCapacity) rows.push(["Supply capacity", listing.supplyCapacity]);
  if (listing.quality) rows.push(["Grade / quality", listing.quality]);
  if (listing.packaging) rows.push(["Packaging", listing.packaging]);
  if (listing.incoterms.length) rows.push(["Incoterms offered", listing.incoterms.join(", ")]);
  if (listing.loadingPort) rows.push([listing.source === "seller" ? "Port / location" : "Port of loading", listing.loadingPort]);
  if (listing.hsCode) rows.push(["HS code", listing.hsCode]);
  if (listing.paymentTerms) rows.push(["Payment terms (as stated by seller)", listing.paymentTerms]);
  if (listing.samplesAvailable != null) rows.push(["Product samples", listing.samplesAvailable ? "Available on request" : "Not available"]);
  return rows;
}

/** Up to three headline facts shown under the price, only when stated. */
function keyFacts(listing: AfricaListingDetail) {
  const facts: Array<{ icon: typeof Package; label: string; value: string }> = [];
  if (listing.moq) facts.push({ icon: Package, label: "Minimum order", value: listing.moq });
  if (listing.leadTimeDays) facts.push({ icon: Clock, label: "Lead time", value: `${listing.leadTimeDays} days` });
  if (listing.incoterms.length) facts.push({ icon: Ship, label: "Incoterms", value: listing.incoterms.slice(0, 3).join(", ") });
  return facts.slice(0, 3);
}

function SupplierPanel({ listing }: { listing: AfricaListingDetail }) {
  if (listing.isSample) {
    return (
      <div className="flex gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <Store className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="text-sm">
          <p className="font-semibold">Sample listing</p>
          <p className="mt-0.5 text-muted-foreground">Not posted by a registered supplier. The TradeEthiopia trade desk handles inquiries.</p>
        </div>
      </div>
    );
  }
  if (!listing.supplier) {
    return (
      <div className="flex gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <Store className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="text-sm">
          <p className="font-semibold">{listing.sellerLabel ? `Listed by ${listing.sellerLabel}` : "Africa Trade catalogue listing"}</p>
          <p className="mt-0.5 text-muted-foreground">
            This seller has no supplier account on Africa Trade. Inquiries are handled by the TradeEthiopia trade desk.
          </p>
        </div>
      </div>
    );
  }
  const supplier = listing.supplier;
  const verifiedOn = formatDate(supplier.verifiedAt);
  return (
    <div>
      <div className="flex gap-3">
        <SupplierAvatar name={supplier.displayName} logoUrl={supplier.logoUrl} size={48} />
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Supplier</p>
          <Link href={supplier.profileUrl} className="block truncate font-semibold hover:text-africa-ink hover:underline">
            {supplier.displayName}
          </Link>
          <p className="mt-0.5 text-xs text-muted-foreground">
            <CountryLabel code={supplier.countryCode} name={supplier.city ? `${supplier.city}, ${listing.countryName}` : undefined} />
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <VerificationBadge verified={supplier.verified} />
        {verifiedOn ? <span className="text-[11px] text-muted-foreground">Checked {verifiedOn}</span> : null}
        {supplier.yearEstablished ? <span className="text-[11px] text-muted-foreground">· Est. {supplier.yearEstablished}</span> : null}
      </div>
      <Link href={supplier.profileUrl} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-africa-ink hover:underline">
        View company profile <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}

export default async function AfricaListingPage({ params }: { params: Params }) {
  const { id } = await params;
  const listing = await getAfricaListing(id);
  if (!listing) notFound();

  const { related, fromSupplier } = await getListingRecommendations(listing, 12).catch((error: unknown) => {
    console.error("Africa Trade recommendations failed:", error);
    return { related: [] as AfricaListingCard[], fromSupplier: [] as AfricaListingCard[] };
  });
  const snapshot = toListingSnapshot(listing);
  // No structured data for sample listings: they are not real offers.
  const jsonLd = listing.isSample ? null : buildListingJsonLd(listing);
  const priceText = describePrice(listing.price);
  const onRequest = priceText === "Price on request";
  const facts = keyFacts(listing);
  const specs = specRows(listing);

  return (
    <AfricaShell
      active="products"
      crumbs={[
        { label: "Products", href: "/marketplace/africa/products" },
        { label: listing.categoryLabel, href: `/marketplace/africa/products?category=${listing.categoryKey}` },
        { label: listing.title },
      ]}
    >
      {jsonLd ? (
        <script
          type="application/ld+json"
          // Only stated facts; JSON-encoded with "<" escaped.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      ) : null}

      {listing.isSample ? (
        <div role="note" className="mb-5 flex gap-3 rounded-xl border border-border bg-card p-4 text-sm">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div>
            <p className="font-semibold">This is a sample listing</p>
            <p className="mt-1 text-muted-foreground">
              It illustrates the kind of product traded on Africa Trade and was not posted by a registered supplier.
              Price and details are indicative only. If you are interested, send an inquiry and the TradeEthiopia trade
              desk will help you find a supplier.
            </p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
        {/* Gallery (first on every screen size) */}
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <ProductGallery images={listing.media} title={listing.title} sample={sampleImageFor(listing.title, listing.categoryKey)} />
        </div>

        {/* Summary + supplier + inquiry: right column on desktop, right after the gallery on mobile */}
        <aside className="space-y-4 lg:sticky lg:top-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
          <div className="rounded-2xl border border-[#edf0ee] bg-card p-5 shadow-[0_2px_10px_rgba(0,0,0,0.03)] dark:border-border">
            <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span className="truncate font-medium">{listing.categoryLabel}</span>
              <CountryLabel code={listing.countryCode} name={listing.countryName} className="shrink-0" />
            </div>
            <div className="mt-2 flex items-start justify-between gap-3">
              <h1 className="text-xl font-bold leading-snug tracking-tight sm:text-[1.4rem]">{listing.title}</h1>
              <div className="flex shrink-0 items-center gap-1.5">
                <CompareToggle snapshot={snapshot} className="[&_button]:border [&_button]:border-slate-200 [&_button]:shadow-none" />
                {listing.source === "catalog" ? (
                  <SaveProductButton africaProductId={listing.id} className="h-9 w-9 shrink-0" />
                ) : (
                  <SaveProductButton b2bProductId={listing.id} className="h-9 w-9 shrink-0" />
                )}
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-[#f7f9f8] p-4 dark:bg-muted">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {onRequest ? "Price" : listing.isSample ? "Indicative price" : "Price as stated by seller"}
              </p>
              <p className={`mt-1 text-2xl font-bold tracking-tight ${onRequest ? "text-foreground" : "text-africa-ink"}`}>{priceText}</p>
              {listing.availability ? (
                <p className="mt-1 text-xs font-medium text-muted-foreground">{AVAILABILITY_LABELS[listing.availability]}</p>
              ) : null}

              {listing.priceTiers.length && listing.price.currency ? (
                <table className="mt-3 w-full text-sm">
                  <caption className="mb-1 text-left text-xs text-muted-foreground">Volume pricing stated by the supplier</caption>
                  <thead>
                    <tr className="text-left text-xs text-muted-foreground">
                      <th scope="col" className="pb-1 font-medium">Quantity{listing.price.unit ? ` (${listing.price.unit})` : ""}</th>
                      <th scope="col" className="pb-1 text-right font-medium">Price per unit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {listing.priceTiers.map((tier) => (
                      <tr key={tier.minQuantity} className="border-t border-border">
                        <td className="py-1.5">
                          {tier.maxQuantity != null
                            ? `${tier.minQuantity.toLocaleString("en")}–${tier.maxQuantity.toLocaleString("en")}`
                            : `${tier.minQuantity.toLocaleString("en")}+`}
                        </td>
                        <td className="py-1.5 text-right font-semibold">{formatMinor(tier.amountMinor, listing.price.currency!)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : null}
            </div>

            {facts.length ? (
              <dl className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                {facts.map((fact) => (
                  <div key={fact.label} className="rounded-lg border border-border px-3 py-2">
                    <dt className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <fact.icon className="h-3.5 w-3.5" aria-hidden="true" /> {fact.label}
                    </dt>
                    <dd className="mt-0.5 truncate text-sm font-semibold">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}

            <a
              href="#inquiry"
              className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-africa text-sm font-semibold text-africa-foreground transition-colors hover:bg-[#0f3d27] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-africa focus-visible:ring-offset-2 dark:hover:bg-[#a6dc3c]"
            >
              <MessageSquareText className="h-4 w-4" aria-hidden="true" />
              {onRequest ? "Request a quotation" : "Send an inquiry"}
            </a>
            {/* Quick alternative to the structured request: chat with the trade desk about this product. */}
            <WhatsAppButton
              title={listing.title}
              href={listing.href}
              className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-800 transition-colors hover:border-[#25D366] hover:bg-[#25D366]/5 dark:border-border dark:bg-card dark:text-foreground"
            >
              <WhatsAppIcon className="h-4 w-4 text-[#1faa53]" />
              Chat on WhatsApp
            </WhatsAppButton>
            <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
              WhatsApp goes to the TradeEthiopia trade desk ({TRADE_DESK_WHATSAPP_DISPLAY}).
            </p>

            <div className="mt-5 border-t border-border pt-4">
              <SupplierPanel listing={listing} />
            </div>
          </div>

          <section id="inquiry" aria-labelledby="inquiry-heading" className="scroll-mt-4 rounded-2xl border border-[#edf0ee] bg-card p-5 dark:border-border">
            <h2 id="inquiry-heading" className="mb-3 text-base font-semibold">Contact &amp; inquiry</h2>
            <ContactPanel
              listingId={listing.id}
              listingSource={listing.source}
              listingTitle={listing.title}
              defaultUnit={listing.price.unit}
              offeredIncoterms={listing.incoterms}
            />
          </section>

          <div className="rounded-2xl border border-[#edf0ee] bg-card p-5 text-sm dark:border-border">
            <p className="flex items-center gap-2 font-semibold">
              <ShieldCheck className="h-4 w-4 text-africa-ink" aria-hidden="true" /> Before you pay
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] text-muted-foreground marker:text-border">
              <li>Confirm price, quantity, Incoterm and delivery date in writing.</li>
              <li>Agree inspection and payment terms before any transfer.</li>
              <li>Africa Trade does not hold payments for product orders.</li>
            </ul>
            <ReportListing listingId={listing.id} source={listing.source} pathname={listing.href} />
          </div>
        </aside>

        {/* Description and specifications */}
        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-2">
          <section aria-labelledby="description-heading" className="rounded-2xl border border-[#edf0ee] bg-card p-5 dark:border-border sm:p-6">
            <h2 id="description-heading" className="text-base font-semibold">Product description</h2>
            {listing.description ? (
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-foreground/90">{listing.description}</p>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">The seller has not added a description. Ask for specifications in your inquiry.</p>
            )}
          </section>

          <section aria-labelledby="specs-heading" className="rounded-2xl border border-[#edf0ee] bg-card p-5 dark:border-border sm:p-6">
            <h2 id="specs-heading" className="text-base font-semibold">Specifications</h2>
            <dl className="mt-3 grid gap-x-8 sm:grid-cols-2">
              {specs.map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-4 border-b border-border py-2.5 text-sm">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-muted-foreground">Only details provided for this listing are shown.</p>

            {listing.certifications.length ? (
              <div className="mt-5">
                <h3 className="text-sm font-semibold">Certifications</h3>
                <ul className="mt-2 space-y-2">
                  {listing.certifications.map((cert) => (
                    <li key={`${cert.name}-${cert.issuer ?? ""}`} className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-medium">{cert.name}</span>
                      {cert.issuer ? <span className="text-muted-foreground">· {cert.issuer}</span> : null}
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          cert.status === "VERIFIED" ? "bg-africa-soft text-africa-ink ring-1 ring-africa-line" : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {cert.status === "VERIFIED" ? "Checked by TradeEthiopia" : "Supplier-declared, not checked"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        </div>
      </div>

      <RecordRecentlyViewed snapshot={snapshot} />

      <div className="mt-10 space-y-10 pb-24 lg:pb-0">
        {related.length ? (
          <section aria-labelledby="related-heading">
            <Carousel
              title="Similar products"
              titleId="related-heading"
              subtitle="Matched on product name, category, supplier and origin"
              action={
                <Link href={`/marketplace/africa/products?category=${listing.categoryKey}`} className="text-xs font-bold text-[#15803d] hover:underline">
                  View category
                </Link>
              }
            >
              <CarouselCards listings={related} />
            </Carousel>
          </section>
        ) : null}

        {fromSupplier.length && listing.supplier ? (
          <section aria-labelledby="supplier-products-heading">
            <Carousel
              title={`More from ${listing.supplier.displayName}`}
              titleId="supplier-products-heading"
              action={
                <Link
                  href={`/marketplace/africa/products?supplier=${encodeURIComponent(listing.supplier.companyId)}`}
                  className="text-xs font-bold text-[#15803d] hover:underline"
                >
                  All products
                </Link>
              }
            >
              <CarouselCards listings={fromSupplier} />
            </Carousel>
          </section>
        ) : null}

        <RecentlyViewed excludeKey={snapshot.key} />
      </div>

      {/* Mobile: restrained sticky action bar, placed above the platform's bottom tab bar. */}
      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t border-slate-200 bg-white/95 px-4 py-2.5 shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.25)] backdrop-blur-md dark:border-border dark:bg-card/95 lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-black text-[#15803d] dark:text-africa-ink">{priceText}</p>
            {listing.moq ? <p className="truncate text-[11px] font-bold text-slate-500">MOQ {listing.moq}</p> : null}
          </div>
          <WhatsAppButton
            title={listing.title}
            href={listing.href}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#1faa53] shadow-sm dark:border-border dark:bg-card"
          >
            <WhatsAppIcon className="h-5 w-5" />
          </WhatsAppButton>
          <a href="#inquiry" className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#15803d] px-4 text-xs font-black text-white shadow-sm hover:bg-[#166534]">
            <MessageSquareText className="h-4 w-4" aria-hidden="true" />
            {onRequest ? "Request a quote" : "Send inquiry"}
          </a>
        </div>
      </div>
      <CompareTray raised />
    </AfricaShell>
  );
}
