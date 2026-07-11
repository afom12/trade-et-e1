import { HeroSection } from "@/features/home/components/hero-section";
import { EcosystemTiles } from "@/features/home/components/ecosystem-tiles";
import { TradexTvSection } from "@/features/home/components/tradex-tv-section";
import { LatestProductsSection } from "@/features/home/components/latest-products-section";
import { VerifiedSuppliersSection } from "@/features/home/components/verified-suppliers-section";
import { StatsBar } from "@/features/home/components/stats-bar";
import { PartnersRow } from "@/features/home/components/partners-row";
import { MobileServiceGrid } from "@/features/home/components/mobile-service-grid";
import { MobileTradexBanner } from "@/features/home/components/mobile-tradex-banner";
import { MobileBottomTabBar } from "@/features/home/components/mobile-bottom-tab-bar";
import Link from "next/link";

export default function LandingPage() {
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
        <div className="grid gap-6 lg:grid-cols-[240px_1fr_280px]">
          {/* Column 1: TradEx TV (Desktop only) */}
          <div className="hidden lg:block">
            <TradexTvSection />
          </div>

          {/* Column 2: Latest B2C Products */}
          <LatestProductsSection />

          {/* Column 3: Verified Suppliers (Desktop only) */}
          <div className="hidden lg:block">
            <VerifiedSuppliersSection />
          </div>
        </div>
      </section>

      {/* ── Statistics Bar ── */}
      <div className="hidden lg:block">
        <StatsBar />
      </div>

      {/* ── Desktop: Ecosystem Spoke Tiles ── */}
      <div className="hidden lg:block">
        <EcosystemTiles />
      </div>

      {/* ── Mobile: Partners Row (above footer) ── */}
      <div className="lg:hidden">
        <PartnersRow />
      </div>

      {/* ── Footer ── */}
      <footer className="border-t border-gray-200 bg-white px-4 py-6 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-[1500px] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-400">
          <span>
            © {new Date().getFullYear()} TradeEthiopia. All rights reserved.
          </span>
          <div className="flex gap-4">
            <Link href="#" className="hover:text-gray-600 transition-colors">
              Privacy
            </Link>
            <Link href="#" className="hover:text-gray-600 transition-colors">
              Terms
            </Link>
            <Link
              href="/sign-in"
              className="hover:text-gray-600 transition-colors"
            >
              Sign In | Register
            </Link>
          </div>
        </div>
      </footer>

      {/* ── Mobile Bottom Tab Bar ── */}
      <MobileBottomTabBar />

      {/* Bottom padding for mobile tab bar */}
      <div className="h-16 lg:hidden" />
    </main>
  );
}
