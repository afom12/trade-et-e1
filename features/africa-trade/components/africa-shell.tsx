import Link from "next/link";
import { ChevronRight, Globe2 } from "lucide-react";
import { MarketplaceSwitcher } from "@/features/marketplaces/components/marketplace-switcher";
import { AFRICA_TRADE_BRAND, AFRICA_TRADE_ENDORSEMENT } from "./labels";

const NAV = [
  { href: "/marketplace/africa", label: "Overview", key: "home" },
  { href: "/marketplace/africa/products", label: "Products", key: "products" },
  { href: "/marketplace/africa/suppliers", label: "Suppliers", key: "suppliers" },
  { href: "/demands", label: "Buyer RFQs", key: "rfqs" },
  { href: "/marketplace/africa/my-quotes", label: "My inquiries & quotes", key: "quotes" },
] as const;

export type AfricaNavKey = (typeof NAV)[number]["key"];

export interface Crumb {
  label: string;
  href?: string;
}

/**
 * Africa Trade page frame. Pages render inside the platform's (main) layout,
 * so the global TradeEthiopia header, navigation and footer stay exactly as
 * on every other marketplace; this adds only the module bar (identity,
 * marketplace switcher, section tabs) and breadcrumbs.
 */
export function AfricaShell({
  active,
  crumbs = [],
  children,
  fullBleedTop,
  wide = false,
}: {
  active: AfricaNavKey;
  crumbs?: Crumb[];
  children: React.ReactNode;
  /** Optional full-width band rendered between the module bar and the page content (e.g. a hero). */
  fullBleedTop?: React.ReactNode;
  /** Wider content area for dense grids (the catalogue). */
  wide?: boolean;
}) {
  const width = wide ? "max-w-[1440px]" : "max-w-7xl";
  return (
    <div data-africa-trade="" className="min-h-screen bg-[#f7f9f8] text-foreground dark:bg-background">
      <div className="border-b border-border bg-card">
        <div className={`mx-auto flex ${width} flex-col gap-2 px-4 pt-3 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:gap-6 lg:pt-0`}>
          <div className="flex items-center gap-3 lg:py-3">
            <Link href="/marketplace/africa" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-africa">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-africa text-africa-foreground">
                <Globe2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="leading-tight">
                <span className="block text-[15px] font-bold tracking-tight">{AFRICA_TRADE_BRAND}</span>
                <span className="block text-[11px] text-muted-foreground">{AFRICA_TRADE_ENDORSEMENT}</span>
              </span>
            </Link>
            <span className="hidden h-6 w-px bg-border sm:block" aria-hidden="true" />
            <div className="ml-auto sm:ml-0">
              <MarketplaceSwitcher />
            </div>
          </div>
          <nav aria-label="Africa Trade" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0 [scrollbar-width:none]">
            <ul className="flex gap-1 whitespace-nowrap">
              {NAV.map((item) => (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    aria-current={item.key === active ? "page" : undefined}
                    className="inline-flex h-11 items-center border-b-2 border-transparent px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-africa aria-[current=page]:border-africa aria-[current=page]:font-semibold aria-[current=page]:text-africa-ink"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>

      {fullBleedTop}

      {crumbs.length ? (
        <nav aria-label="Breadcrumb" className={`mx-auto ${width} px-4 pt-4 sm:px-6`}>
          <ol className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
            <li>
              <Link href="/marketplace/africa" className="hover:text-foreground hover:underline">Africa Trade</Link>
            </li>
            {crumbs.map((crumb, index) => (
              <li key={`${crumb.label}-${index}`} className="flex min-w-0 items-center gap-1">
                <ChevronRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                {crumb.href && index < crumbs.length - 1 ? (
                  <Link href={crumb.href} className="hover:text-foreground hover:underline">{crumb.label}</Link>
                ) : (
                  <span aria-current={index === crumbs.length - 1 ? "page" : undefined} className="line-clamp-1 font-medium text-foreground">
                    {crumb.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      ) : null}

      <main id="africa-trade-main" className={`mx-auto ${width} px-4 pb-16 pt-5 sm:px-6`}>
        {children}
      </main>
    </div>
  );
}
