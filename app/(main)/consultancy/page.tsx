import { Metadata } from "next";
import { ConsultancyHero } from "@/features/consultancy/components/consultancy-hero";
import { ConsultancyMainContent } from "@/features/consultancy/components/consultancy-main-content";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";

export const metadata: Metadata = {
  title:
    "Business Growth & International Trade Consultancy | TradeEthiopia Group",
  description:
    "Get expert advice before you invest, import, export or expand. TradeEthiopia Group provides business, trade, investment and market-entry consultancy for entrepreneurs, SMEs, exporters, importers, investors, cooperatives and organizations.",
};

export default function ConsultancyPage() {
  return (
    <main className="min-h-screen bg-white dark:bg-slate-950">
      {/* ── Top Hero Banner (Exact Master Poster Match) ── */}
      <ConsultancyHero />

      {/* ── Main Poster Body (10 Packages + Add-Ons & Application Form) ── */}
      <ConsultancyMainContent />

      {/* ── Platform Footer ── */}
      <MarketplaceFooter />
    </main>
  );
}
