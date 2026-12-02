import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { AfricaSupplierCard } from "../server/suppliers";
import { formatDate } from "./labels";
import { CountryLabel, SupplierAvatar, VerificationBadge } from "./ui";

/**
 * Directory card for a supplier company. Every fact comes from the company's
 * own profile or the platform's verification record; missing facts are
 * omitted rather than filled in.
 */
export function SupplierCard({ supplier }: { supplier: AfricaSupplierCard }) {
  const verifiedOn = formatDate(supplier.verifiedAt);
  const productsHref = `/marketplace/africa/products?q=${encodeURIComponent(supplier.displayName)}`;

  return (
    <article className="flex h-full flex-col rounded-2xl border border-[#edf0ee] bg-card p-4 shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition-shadow hover:shadow-[0_12px_28px_-16px_rgba(17,24,28,0.25)] dark:border-border sm:p-5">
      <div className="flex items-start gap-3">
        <SupplierAvatar name={supplier.displayName} logoUrl={supplier.logoUrl} size={52} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-semibold leading-tight">
            <Link href={supplier.profileUrl} className="hover:text-africa-ink hover:underline">
              {supplier.displayName}
            </Link>
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            <CountryLabel code={supplier.countryCode} name={supplier.city ? `${supplier.city}, ${supplier.countryName}` : supplier.countryName} />
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <VerificationBadge verified={supplier.verified} />
        {verifiedOn ? <span className="text-[11px] text-muted-foreground">Checked {verifiedOn}</span> : null}
      </div>

      {supplier.tagline ? <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{supplier.tagline}</p> : null}

      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl bg-[#f7f9f8] p-3 text-xs dark:bg-muted">
        <div>
          <dt className="text-muted-foreground">Live listings</dt>
          <dd className="mt-0.5 font-semibold text-foreground">{supplier.listingCount.toLocaleString("en")}</dd>
        </div>
        {supplier.yearEstablished ? (
          <div>
            <dt className="text-muted-foreground">Established</dt>
            <dd className="mt-0.5 font-semibold text-foreground">{supplier.yearEstablished}</dd>
          </div>
        ) : null}
        {supplier.categories.length ? (
          <div className="col-span-2">
            <dt className="text-muted-foreground">Trades in</dt>
            <dd className="mt-0.5 line-clamp-1 font-medium text-foreground">{supplier.categories.join(" · ")}</dd>
          </div>
        ) : null}
      </dl>

      <div className="mt-auto flex gap-2 pt-4">
        <Link
          href={productsHref}
          className="inline-flex h-9 flex-1 items-center justify-center rounded-lg border border-border text-sm font-semibold transition-colors hover:border-africa/40 hover:bg-africa-soft"
        >
          View products
        </Link>
        <Link
          href={supplier.profileUrl}
          className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-africa text-sm font-semibold text-africa-foreground transition-colors hover:bg-[#0f3d27] dark:hover:bg-[#a6dc3c]"
        >
          Company profile <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
