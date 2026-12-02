import Link from "next/link";
import { Building2, ShieldCheck } from "lucide-react";
import { SaveProductButton } from "@/features/buyer-dashboard/components/save-product-button";
import { describePrice } from "../lib/money";
import type { AfricaListingCard } from "../types";
import { AVAILABILITY_LABELS } from "./labels";
import { ProductImage } from "./product-image";
import { CountryLabel } from "./ui";
import { CompareToggle } from "./compare";
import { toListingSnapshot } from "../lib/snapshot";
import { sampleImageFor } from "../lib/sample-image";
import { WhatsAppButton, WhatsAppIcon } from "./whatsapp-button";

/**
 * Africa Trade product card — the original Africa catalogue design
 * (square photo, country tag, category chip, bold title, supplier, green
 * price, MOQ, Details + action) kept as-is, with three honest changes:
 *   - the fixed "★ 4.8" rating is replaced by "Verified", shown only for
 *     suppliers that passed TradeEthiopia verification;
 *   - the WhatsApp button now opens the trade desk chat pre-filled with this
 *     product's name and link (it used to send one generic message), while
 *     "Details" leads to the full page with the structured quote request;
 *   - listings without a photo show a labelled "Sample image" (lib/sample-image.ts);
 *   - real flag images instead of emoji (which Windows renders as letters).
 */

function SaveButton({ listing, className }: { listing: AfricaListingCard; className: string }) {
  return listing.source === "catalog" ? (
    <SaveProductButton africaProductId={listing.id} className={className} />
  ) : (
    <SaveProductButton b2bProductId={listing.id} className={className} />
  );
}

function sellerText(listing: AfricaListingCard): string {
  if (listing.isSample) return "Sample listing · not from a registered supplier";
  if (listing.supplier) return listing.supplier.displayName;
  return listing.sellerLabel ? `${listing.sellerLabel} · via trade desk` : "Via TradeEthiopia trade desk";
}

function CategoryChip({ listing }: { listing: AfricaListingCard }) {
  return (
    <span className="truncate rounded border border-emerald-100/60 bg-emerald-50 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:border-transparent dark:bg-africa-soft dark:text-africa-ink">
      {listing.categoryLabel.split(" & ")[0]}
    </span>
  );
}

function VerifiedMark({ listing }: { listing: AfricaListingCard }) {
  if (!listing.supplier?.verified || listing.isSample) return null;
  return (
    <span className="flex shrink-0 items-center gap-0.5 text-[10px] font-black text-[#15803d] dark:text-africa-ink">
      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
      <span>Verified</span>
    </span>
  );
}

function StatusTag({ listing }: { listing: AfricaListingCard }) {
  if (listing.isSample) {
    return <span className="rounded-md bg-black/70 px-2 py-0.5 text-[9px] font-black text-white backdrop-blur-sm">Sample listing</span>;
  }
  if (listing.availability) {
    return (
      <span className="rounded-md bg-white/95 px-2 py-0.5 text-[9px] font-black text-slate-800 shadow-2xs">
        {AVAILABILITY_LABELS[listing.availability]}
      </span>
    );
  }
  return null;
}

export function ListingCard({ listing, priority = false }: { listing: AfricaListingCard; priority?: boolean }) {
  const price = describePrice(listing.price);

  return (
    <div className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-2xs transition-all duration-300 hover:border-emerald-400 hover:shadow-xl dark:border-border dark:bg-card sm:p-3">
      {/* Photo area: the link fills it; save / compare are sibling controls (no buttons inside a link). */}
      <div className="relative mb-2.5 aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-100 bg-slate-50 dark:border-border dark:bg-muted">
        <Link href={listing.href} aria-label={listing.title} className="absolute inset-0 block">
          <ProductImage
            src={listing.image}
            sample={sampleImageFor(listing.title, listing.categoryKey)}
            sampleBadgeClassName="left-2 top-9"
            alt=""
            sizes="(min-width: 1280px) 300px, (min-width: 640px) 33vw, 50vw"
            priority={priority}
            className="transition duration-500 group-hover:scale-105"
          />
        </Link>
        {listing.countryCode ? (
          <span className="pointer-events-none absolute left-2 top-2 flex max-w-[65%] items-center rounded-md border border-slate-200/60 bg-white/95 px-1.5 py-0.5 text-[10px] font-black text-slate-800 shadow-2xs backdrop-blur-md sm:px-2">
            <CountryLabel code={listing.countryCode} name={listing.countryName} />
          </span>
        ) : null}
        <SaveButton listing={listing} className="absolute right-2 top-2 z-10 h-8 w-8 rounded-full bg-white/90 shadow-sm backdrop-blur-md" />
        <span className="pointer-events-none absolute bottom-2 left-2">
          <StatusTag listing={listing} />
        </span>
        <CompareToggle snapshot={toListingSnapshot(listing)} className="absolute bottom-2 right-2 z-10 hidden sm:block" />
      </div>

      <div className="flex flex-1 flex-col justify-between">
        <div>
          <div className="mb-1 flex items-center justify-between gap-1">
            <CategoryChip listing={listing} />
            <VerifiedMark listing={listing} />
          </div>
          <Link
            href={listing.href}
            className="line-clamp-2 text-xs font-black leading-snug text-slate-900 transition-colors group-hover:text-[#15803d] dark:text-foreground sm:text-sm"
          >
            {listing.title}
          </Link>
          {listing.supplier && !listing.isSample ? (
            <Link
              href={listing.supplier.profileUrl}
              className="mt-1 flex items-center gap-1 truncate text-[11px] font-medium text-slate-500 hover:text-[#15803d] hover:underline dark:text-muted-foreground"
            >
              <Building2 className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
              <span className="truncate">{sellerText(listing)}</span>
            </Link>
          ) : (
            <p className="mt-1 flex items-center gap-1 truncate text-[11px] font-medium text-slate-500 dark:text-muted-foreground">
              <Building2 className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
              <span className="truncate">{sellerText(listing)}</span>
            </p>
          )}
        </div>

        <div className="mt-2.5 border-t border-slate-100 pt-2 dark:border-border">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <p className="min-w-0 truncate text-xs font-black text-[#15803d] dark:text-africa-ink sm:text-sm">{price}</p>
            {listing.moq ? <p className="shrink-0 truncate text-[9px] font-bold text-slate-400 sm:text-[10px]">MOQ {listing.moq}</p> : null}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <Link
              href={listing.href}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-center text-[11px] font-bold text-slate-700 transition hover:bg-slate-100 dark:border-border dark:bg-muted dark:text-foreground"
            >
              Details
            </Link>
            <WhatsAppButton
              title={listing.title}
              href={listing.href}
              className="flex w-full items-center justify-center gap-1 rounded-lg bg-[#15803d] px-2 py-1.5 text-[11px] font-black text-white shadow-2xs transition hover:bg-[#166534]"
            >
              <WhatsAppIcon />
              {/* Two-column phone cards are too narrow for the full word next to the icon. */}
              <span className="sm:hidden">Chat</span>
              <span className="hidden sm:inline">WhatsApp</span>
            </WhatsAppButton>
          </div>
        </div>
      </div>
    </div>
  );
}

/** List view row — the original list design with the same honest changes as the card. */
export function ListingRow({ listing, priority = false }: { listing: AfricaListingCard; priority?: boolean }) {
  const price = describePrice(listing.price);
  return (
    <div className="group relative flex gap-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs transition-all hover:border-emerald-400 hover:shadow-lg dark:border-border dark:bg-card">
      <SaveButton listing={listing} className="absolute right-3 top-3 z-10 h-8 w-8" />

      <Link
        href={listing.href}
        aria-label={listing.title}
        className="relative block h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-50 dark:border-border dark:bg-muted sm:h-36 sm:w-36"
      >
        <ProductImage
          src={listing.image}
          sample={sampleImageFor(listing.title, listing.categoryKey)}
          sampleBadgeClassName="bottom-2 left-2"
          alt=""
          sizes="144px"
          priority={priority}
          className="transition duration-300 group-hover:scale-105"
        />
        {listing.countryCode ? (
          <span className="absolute left-2 top-2 flex items-center rounded bg-black/70 px-2 py-0.5 text-[9px] font-black text-white backdrop-blur-sm">
            <CountryLabel code={listing.countryCode} name={listing.countryName} />
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col justify-between pr-8">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <CategoryChip listing={listing} />
            {listing.supplier?.verified && !listing.isSample ? (
              <>
                <span className="text-slate-300" aria-hidden="true">•</span>
                <span className="flex items-center gap-1 text-[10px] font-bold text-[#15803d] dark:text-africa-ink">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Verified supplier
                </span>
              </>
            ) : null}
            <StatusTag listing={listing} />
          </div>
          <Link
            href={listing.href}
            className="mt-1 block text-sm font-black text-slate-900 transition-colors group-hover:text-[#15803d] dark:text-foreground sm:text-base"
          >
            {listing.title}
          </Link>
          <p className="mt-1 hidden text-xs text-slate-500 dark:text-muted-foreground sm:block">{sellerText(listing)}</p>
        </div>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-2 dark:border-border">
          <div>
            <p className="text-sm font-black text-[#15803d] dark:text-africa-ink sm:text-base">{price}</p>
            {listing.moq ? <p className="mt-0.5 text-[10px] font-bold text-slate-500">MOQ: {listing.moq}</p> : null}
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={listing.href}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-border dark:bg-muted dark:text-foreground"
            >
              View Details
            </Link>
            <WhatsAppButton
              title={listing.title}
              href={listing.href}
              className="flex items-center gap-1.5 rounded-lg bg-[#15803d] px-4 py-1.5 text-xs font-black text-white shadow-2xs transition hover:bg-[#166534]"
            >
              <WhatsAppIcon />
              <span>WhatsApp</span>
            </WhatsAppButton>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ListingGrid({
  listings,
  priorityCount = 0,
  columns = 4,
  view = "grid",
}: {
  listings: AfricaListingCard[];
  priorityCount?: number;
  columns?: 3 | 4;
  view?: "grid" | "list";
}) {
  if (view === "list") {
    return (
      <div className="space-y-3">
        {listings.map((listing, index) => (
          <ListingRow key={`${listing.source}-${listing.id}`} listing={listing} priority={index < priorityCount} />
        ))}
      </div>
    );
  }
  // The catalogue grid (columns=3) sizes itself from its own width with a
  // container query, so it always shows 4 columns when there is room next to
  // the filter panel, as in the original layout; other grids use breakpoints.
  if (columns === 3) {
    return (
      <div className="@container">
        <div className="grid grid-cols-2 gap-4 @[34rem]:grid-cols-3 @[52rem]:grid-cols-4">
          {listings.map((listing, index) => (
            <ListingCard key={`${listing.source}-${listing.id}`} listing={listing} priority={index < priorityCount} />
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
      {listings.map((listing, index) => (
        <ListingCard key={`${listing.source}-${listing.id}`} listing={listing} priority={index < priorityCount} />
      ))}
    </div>
  );
}

/** Placeholder grid shown while listings load. */
export function ListingGridSkeleton({ count = 8, columns = 4 }: { count?: number; columns?: 3 | 4 }) {
  const grid = columns === 3 ? "@[34rem]:grid-cols-3 @[52rem]:grid-cols-4" : "sm:grid-cols-3 xl:grid-cols-4";
  return (
    <div className="@container" aria-hidden="true">
      <div className={`grid grid-cols-2 gap-4 ${grid}`}>
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-border dark:bg-card">
            <div className="mb-3 aspect-square animate-pulse rounded-xl bg-slate-100 dark:bg-muted" />
            <div className="space-y-2">
              <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100 dark:bg-muted" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-slate-100 dark:bg-muted" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100 dark:bg-muted" />
              <div className="mt-3 h-4 w-2/5 animate-pulse rounded bg-slate-100 dark:bg-muted" />
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <div className="h-7 animate-pulse rounded-lg bg-slate-100 dark:bg-muted" />
                <div className="h-7 animate-pulse rounded-lg bg-slate-100 dark:bg-muted" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
