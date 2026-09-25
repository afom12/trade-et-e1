import { HeroSection } from "@/features/home/components/hero-section";
import { EcosystemTiles } from "@/features/home/components/ecosystem-tiles";
import { TradexTvSection } from "@/features/home/components/tradex-tv-section";
import { LatestProductsSection } from "@/features/home/components/latest-products-section";
import { VerifiedSuppliersSection } from "@/features/home/components/verified-suppliers-section";
import { B2BShowcaseSection } from "@/features/home/components/b2b-showcase-section";
import { PartnersRow } from "@/features/home/components/partners-row";
import { BusinessHubsSection } from "@/features/home/components/business-hubs-section";
import { MobileServiceGrid } from "@/features/home/components/mobile-service-grid";
import { MobileTradexBanner } from "@/features/home/components/mobile-tradex-banner";
import { PromotionsShowcaseSection } from "@/features/home/components/promotions-showcase-section";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { getHomepageData } from "@/lib/homepage-data";

export default async function LandingPage() {
  const { products, suppliers, promotions } = await getHomepageData();

  return (
    <main className="min-h-screen bg-[#f5f6f8]">
      {/* ── Hero Section ── */}
      <HeroSection />

      {/* ── Partners Row ── */}
      <div className="hidden lg:block">
        <PartnersRow />
      </div>

      {/* ── Mobile: Service Grid ── */}
      <MobileServiceGrid />

      {/* ── Mobile: TradEx TV Banner ── */}
      <MobileTradexBanner />

      {/* ── Three-Column Dashboard Content ── */}
      <section className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-10">
        <div className="grid gap-6 items-stretch lg:grid-cols-[240px_1fr_280px]">
          {/* Column 1: TradEx TV (Desktop only) */}
          <div className="hidden lg:block h-full">
            <TradexTvSection />
          </div>

          {/* Column 2: Latest products across every marketplace */}
          <LatestProductsSection
            initialProducts={products.latest}
            initialPromotion={promotions[0]}
          />

          {/* Column 3: Verified Suppliers (Desktop only) */}
          <div className="hidden lg:block h-full">
            <VerifiedSuppliersSection initialCompanies={suppliers} />
          </div>
        </div>
      </section>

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

      {/* ── Mobile: Partners Row (above footer) ── */}
      <div className="lg:hidden">
        <BusinessHubsSection idSuffix="mobile" />
        <PartnersRow />
      </div>

      {/* ── Footer ── */}
      <MarketplaceFooter />
    </main>
  );
}
