import { Plus_Jakarta_Sans } from "next/font/google";
import { HeroSection } from "@/features/home/components/hero-section";
import { MobileHomeIntro } from "@/features/home/components/mobile-home-intro";
import { EcosystemTiles } from "@/features/home/components/ecosystem-tiles";
import { TradexTvSection } from "@/features/home/components/tradex-tv-section";
import { LatestProductsSection } from "@/features/home/components/latest-products-section";
import { VerifiedSuppliersSection } from "@/features/home/components/verified-suppliers-section";
import { DesktopVerifiedSuppliersStrip } from "@/features/home/components/desktop-verified-suppliers-strip";
import { B2BShowcaseSection } from "@/features/home/components/b2b-showcase-section";
import { PartnersRow } from "@/features/home/components/partners-row";
import { BusinessHubsSection } from "@/features/home/components/business-hubs-section";
import { MobileServiceGrid } from "@/features/home/components/mobile-service-grid";
import { MobileRfqCallout } from "@/features/home/components/mobile-rfq-callout";
import { PromotionsShowcaseSection } from "@/features/home/components/promotions-showcase-section";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { getHomepageData } from "@/lib/homepage-data";

// Homepage-only typeface. It is loaded here (not in the root layout) so other
// routes do not download it; `font-home` in globals.css falls back to Geist.
const homeFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

// TEMPORARY: hides the desktop-only TradEx TV (left) and Verified Suppliers
// (right) columns so the products column spans the full width. In that layout
// the product rail shows more, slightly smaller cards and the "Sell on
// TradeEthiopia" banner is swapped for a verified-suppliers strip (desktop only).
// Set back to `true` to restore the three-column layout. Mobile is unaffected.
const SHOW_DESKTOP_SIDE_COLUMNS = false;

export default async function LandingPage() {
  const { products, suppliers, promotions } = await getHomepageData();

  return (
    <main className="min-h-screen bg-[#f4f5f7]">
      <div className={`${homeFont.variable} font-home`}>
        {/* ── Mobile: greeting, headline and search ── */}
        <MobileHomeIntro />

        {/* ── Hero Section ── */}
        <HeroSection />

        {/*
          Every section below the hero shares one gutter (16px mobile, 24px
          tablet, 40px desktop) and one vertical rhythm (28px → 28px → 32px).
          Sections render only their own content and never set outer spacing.
        */}
        <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-7 px-4 pb-8 pt-7 sm:gap-7 sm:px-6 sm:py-7 lg:gap-8 lg:px-10 lg:py-8">
          {/* ── Desktop: Partners Row (below hero) ── */}
          <div className="hidden lg:block">
            <PartnersRow variant="card" />
          </div>

          {/* ── Mobile: Service Grid ── */}
          <MobileServiceGrid />

          {/* ── Mobile: "Can't find what you need?" Request for Quotation callout ── */}
          <MobileRfqCallout />

          {/* ── Three-Column Dashboard Content ── */}
          <section
            className={`grid grid-cols-1 items-stretch gap-5 sm:gap-6 ${
              SHOW_DESKTOP_SIDE_COLUMNS
                ? "lg:grid-cols-[240px_minmax(0,1fr)_280px]"
                : ""
            }`}
          >
            {/* Column 1: TradEx TV (Desktop only) */}
            {SHOW_DESKTOP_SIDE_COLUMNS && (
              <div className="hidden h-full lg:block">
                <TradexTvSection />
              </div>
            )}

            {/* Column 2: Latest products across every marketplace */}
            <LatestProductsSection
              initialProducts={products.latest}
              initialPromotion={promotions[0]}
              wideDesktop={!SHOW_DESKTOP_SIDE_COLUMNS}
            />

            {/* Column 3: Verified Suppliers (Desktop only) */}
            {SHOW_DESKTOP_SIDE_COLUMNS && (
              <div className="hidden h-full lg:block">
                <VerifiedSuppliersSection initialCompanies={suppliers} />
              </div>
            )}
          </section>

          {/* ── Desktop: Verified Suppliers strip (replaces the "Sell on TradeEthiopia" banner) ── */}
          {!SHOW_DESKTOP_SIDE_COLUMNS && (
            <DesktopVerifiedSuppliersStrip companies={suppliers} />
          )}

          {/* ── B2B Wholesale Showcase (Gateway to B2B Marketplace) ── */}
          <B2BShowcaseSection initialProducts={products.featured} />

          {/* ── Featured Promotions Showcase ── */}
          <PromotionsShowcaseSection initialPromotions={promotions} />

          {/* ── Business Hubs Section (Desktop) ── */}
          <div className="hidden lg:block">
            <BusinessHubsSection idSuffix="desktop" />
          </div>

          {/* ── Desktop: Ecosystem Spoke Tiles ── */}
          <div className="hidden lg:block">
            <EcosystemTiles />
          </div>

          {/* ── Mobile: Business Hubs + Partners Row (above footer) ── */}
          <div className="flex flex-col gap-7 lg:hidden">
            <BusinessHubsSection idSuffix="mobile" />
            <PartnersRow variant="card" />
          </div>
        </div>
      </div>

      {/* ── Footer ── */}
      <MarketplaceFooter />
    </main>
  );
}
