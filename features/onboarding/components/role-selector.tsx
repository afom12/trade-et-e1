"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Globe,
  Loader2,
  Lock,
  LogOut,
  Network,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { ModeToggle } from "@/components/mode-toggle";
import {
  type SellerMarketStream,
} from "@/lib/seller-market-streams";
import {
  DEFAULT_SELLER_COUNTRY_CODE,
  SELLER_COUNTRY_STORAGE_KEY,
  isEthiopiaCountry,
  getCountryByCode,
  getAvailableMarketStreamsForCountry,
  getDefaultMarketsForCountry,
} from "@/lib/seller-country-markets";
import { CountryFlag } from "@/components/country-flag";
import { BecomeSellerModal } from "@/features/buyer-dashboard/components/become-seller-modal";

type RoleOption = "BUYER" | "SUPPLIER";

const MARKET_ICONS: Record<SellerMarketStream["iconType"], typeof Store> = {
  store: Store,
  anchor: Anchor,
  warehouse: Building2,
  globe: Globe,
  network: Network,
};

function getBadgeClasses(variant: SellerMarketStream["badgeVariant"]) {
  switch (variant) {
    case "emerald":
      return "bg-emerald-50 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800";
    case "indigo":
      return "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800";
    case "sky":
      return "bg-sky-50 text-sky-800 border-sky-200/80 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800";
    case "purple":
      return "bg-purple-50 text-purple-700 border-purple-200/80 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800";
    case "slate":
    default:
      return "bg-slate-100 text-slate-700 border-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
  }
}

export default function RoleSelector() {
  const router = useRouter();
  const [selected, setSelected] = useState<RoleOption | null>(null);
  const [loading, setLoading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Country selected during account registration (defaults to Ethiopia)
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem(SELLER_COUNTRY_STORAGE_KEY) || DEFAULT_SELLER_COUNTRY_CODE;
    }
    return DEFAULT_SELLER_COUNTRY_CODE;
  });

  const currentCountry = getCountryByCode(selectedCountryCode);
  const isEth = isEthiopiaCountry(selectedCountryCode);
  const availableStreams = getAvailableMarketStreamsForCountry(selectedCountryCode);

  const [selectedMarkets, setSelectedMarkets] = useState<string[]>(() =>
    getDefaultMarketsForCountry(selectedCountryCode)
  );

  const [sellerJourneyOpen, setSellerJourneyOpen] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(SELLER_COUNTRY_STORAGE_KEY);
      if (stored && stored !== selectedCountryCode) {
        setSelectedCountryCode(stored);
        setSelectedMarkets(getDefaultMarketsForCountry(stored));
      }
    } catch {
      // ignore
    }
  }, [selectedCountryCode]);

  const toggleMarket = (marketId: string) => {
    setSelectedMarkets((prev) =>
      prev.includes(marketId)
        ? prev.length > 1
          ? prev.filter((id) => id !== marketId)
          : prev
        : [...prev, marketId]
    );
  };

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await authClient.signOut();
    } catch {
      // ignore error
    } finally {
      window.location.href = "/sign-in";
    }
  }

  async function handleRoleSelect(role: RoleOption) {
    if (loading) return;
    setSelected(role);
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/user/select-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          countryCode: role === "SUPPLIER" ? selectedCountryCode : undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Failed to save your selection.");
      }

      if (role === "BUYER") {
        router.replace("/mydashboard");
      } else {
        try {
          localStorage.setItem("trade_et_seller_selected_markets", JSON.stringify(selectedMarkets));
          localStorage.setItem(SELLER_COUNTRY_STORAGE_KEY, selectedCountryCode);
        } catch {
          // ignore
        }
        setLoading(false);
        setSellerJourneyOpen(true);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred.");
      setLoading(false);
      setSelected(null);
    }
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-gradient-to-br from-[#f2fbf7] via-[#f8fafc] to-[#e6f7f0] dark:from-[#06140e] dark:via-[#09111e] dark:to-[#051712]">
      {/* ── Background Vector Art & Pattern Overlays ── */}
      <div
        className="pointer-events-none absolute right-4 top-16 h-48 w-48 opacity-25 dark:opacity-10 sm:right-12 sm:top-20 sm:h-64 sm:w-64"
        style={{
          backgroundImage: `radial-gradient(#94a3b8 1.5px, transparent 1.5px)`,
          backgroundSize: "16px 16px",
        }}
      />
      <div className="pointer-events-none absolute -left-20 top-12 h-96 w-96 rounded-full bg-gradient-to-br from-[#a7f3d0]/30 to-[#6ee7b7]/15 blur-3xl dark:from-[#064e3b]/30 dark:to-[#047857]/20" />
      <div className="pointer-events-none absolute -bottom-20 -right-20 h-96 w-96 rounded-full bg-gradient-to-tl from-[#6ee7b7]/25 to-[#34d399]/15 blur-3xl dark:from-[#064e3b]/30 dark:to-[#022c22]/20" />

      {/* ── Top Navigation Bar (Figma-grade clean header) ── */}
      <header className="sticky top-0 z-30 w-full border-b border-slate-200/60 bg-white/70 backdrop-blur-md dark:border-slate-800/60 dark:bg-[#07131b]/70">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-3 sm:px-6">
          {/* Left Action: Back to Home */}
          <Link
            href="/"
            className="group inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs backdrop-blur-xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:bg-slate-800 active:scale-[0.98] cursor-pointer"
            aria-label="Back to Home"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-slate-500 transition-transform group-hover:-translate-x-0.5 dark:text-slate-400" />
            <span>Back to Home</span>
          </Link>

          {/* Right Actions: Mode Toggle & Sign Out */}
          <div className="flex items-center gap-2">
            <ModeToggle />
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-bold text-red-600 shadow-2xs backdrop-blur-xs transition-all hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-red-900/50 dark:bg-slate-900/90 dark:text-red-400 dark:hover:bg-red-950/40 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
              aria-label="Sign Out"
            >
              {signingOut ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span className="hidden sm:inline">Signing out...</span>
                </>
              ) : (
                <>
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ── Main Centered Content ── */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-3 py-6 sm:px-6 sm:py-8">
        <div className="flex w-full max-w-xl flex-col items-center">
          {/* ── Header Section ── */}
          <div className="mb-3 text-center sm:mb-4">
            {/* Success Pill Badge */}
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white/90 px-3 py-0.5 shadow-xs backdrop-blur-xs dark:border-emerald-800/60 dark:bg-[#0c1e17]/90 sm:px-3.5 sm:py-1">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#10b981] text-white">
                <Check className="h-2.5 w-2.5 stroke-[3]" />
              </span>
              <span className="text-[11px] font-bold tracking-tight text-[#047857] dark:text-emerald-400 sm:text-xs">
                Account Successfully Created
              </span>
            </div>

            {/* Heading */}
            <h1 className="mt-1.5 text-xl font-black tracking-tight text-[#0c1a30] dark:text-white sm:text-2xl md:text-3xl">
              How will you use{" "}
              <span className="text-[#059669] dark:text-[#34d399]">TradeEthiopia?</span>
            </h1>

            {/* Subtitle */}
            <p className="mx-auto mt-1 max-w-md text-[11px] font-medium leading-tight text-slate-500 dark:text-slate-400 sm:text-xs">
              {isEth
                ? "Select your local marketplace channels below to view packages and register your business, or continue as a buyer."
                : `Select your cross-border marketplace channels for ${currentCountry.name} to view packages, or continue as a buyer.`}
            </p>
          </div>

          {/* ── Main Seller Card with Filtered Marketplace Channels ── */}
          <div className="w-full rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-lg shadow-emerald-950/5 backdrop-blur-sm dark:border-slate-800 dark:bg-[#0c1820]/95 sm:p-4.5">
            {/* ══════════════════════════════════════════════════════════════
                DYNAMIC MARKETPLACE CHANNELS (FILTERED BY ACCOUNT COUNTRY)
               ══════════════════════════════════════════════════════════════ */}
            <div className="mb-2 flex items-center justify-between px-0.5">
              <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-200 sm:text-xs">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Available Channels ({availableStreams.length})
              </span>
              <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-[#005a36] dark:bg-emerald-950/60 dark:text-emerald-300">
                <CountryFlag code={currentCountry.code} className="h-3 w-4.5 rounded-xs object-cover border border-black/10 shrink-0" />
                <span>{currentCountry.name}</span>
                <span className="text-slate-300 dark:text-slate-600">·</span>
                <span>{selectedMarkets.length} selected</span>
              </span>
            </div>

            {/* List of Country-Compliant Marketplaces */}
            <div className="space-y-1.5 sm:space-y-2" role="group" aria-label="Available Marketplaces">
              {availableStreams.map((market) => {
                const isChecked = selectedMarkets.includes(market.id);
                const Icon = MARKET_ICONS[market.iconType] ?? Store;

                return (
                  <button
                    key={market.id}
                    type="button"
                    onClick={() => toggleMarket(market.id)}
                    aria-pressed={isChecked}
                    className={`group flex min-h-[46px] w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005a36] sm:min-h-[50px] sm:px-3.5 sm:py-2.5 ${
                      isChecked
                        ? "border-[#005a36] bg-emerald-50/70 shadow-xs ring-1 ring-[#005a36] dark:border-emerald-600 dark:bg-emerald-950/30"
                        : "border-slate-200/90 bg-slate-50/50 hover:border-slate-300 hover:bg-slate-100/70 dark:border-slate-800/80 dark:bg-slate-900/40 dark:hover:border-slate-700"
                    }`}
                  >
                    {/* Icon */}
                    <span
                      className={`flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-lg transition-colors sm:h-8 sm:w-8 ${
                        isChecked
                          ? "bg-[#005a36] text-white shadow-xs"
                          : "bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>

                    {/* Text details */}
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                          {market.title}
                        </span>
                        <span
                          className={`rounded-full border px-1.5 py-0.2 text-[9px] font-semibold leading-none sm:text-[10px] ${getBadgeClasses(
                            market.badgeVariant
                          )}`}
                        >
                          {market.badge}
                        </span>
                      </span>
                      <span className="block truncate text-[10px] font-medium text-slate-500 dark:text-slate-400 sm:text-[11px]">
                        {market.subtitle}
                      </span>
                    </span>

                    {/* Multi-select checkbox indicator */}
                    <span
                      aria-hidden="true"
                      className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        isChecked
                          ? "border-[#005a36] bg-[#005a36] text-white shadow-xs"
                          : "border-slate-300 bg-white group-hover:border-slate-400 dark:border-slate-600 dark:bg-slate-900"
                      }`}
                    >
                      {isChecked && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* ── Error Message ── */}
            {error && (
              <div className="mt-2 rounded-xl border border-red-200 bg-red-50 p-2 text-center text-xs font-semibold text-red-600 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                {error}
              </div>
            )}

            {/* ── Primary Action: Register Business & View Plans ── */}
            <div className="mt-3 sm:mt-3.5">
              <button
                type="button"
                onClick={() => handleRoleSelect("SUPPLIER")}
                disabled={loading}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#005a36] via-[#047857] to-[#10b981] px-4 py-2.5 text-xs font-black text-white shadow-md shadow-emerald-700/25 transition-all duration-200 hover:shadow-lg hover:shadow-emerald-700/35 hover:brightness-105 active:scale-[0.99] disabled:opacity-60 sm:min-h-[46px] sm:text-sm cursor-pointer"
              >
                {loading && selected === "SUPPLIER" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Setting up seller account...</span>
                  </>
                ) : (
                  <>
                    <span>Register My Business & View Plans</span>
                    <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                  </>
                )}
              </button>
            </div>

            {/* ── Secondary Action: Buyer Pathway ── */}
            <div className="mt-2 text-center">
              <button
                type="button"
                onClick={() => handleRoleSelect("BUYER")}
                disabled={loading}
                className="group inline-flex items-center justify-center gap-1.5 py-1 text-[11px] font-semibold text-slate-600 transition-colors hover:text-[#005a36] dark:text-slate-400 dark:hover:text-emerald-400 sm:text-xs cursor-pointer"
              >
                <span>Looking to buy products only?</span>
                <span className="font-bold text-[#005a36] underline decoration-emerald-300 underline-offset-2 transition group-hover:decoration-[#005a36] dark:text-emerald-400">
                  Continue as Buyer →
                </span>
              </button>
            </div>
          </div>

          {/* ── Bottom Micro Trust Bar ── */}
          <div className="mt-2.5 flex w-full items-center justify-around rounded-xl border border-slate-200/60 bg-white/60 px-3 py-1.5 text-[10px] font-medium text-slate-500 backdrop-blur-xs dark:border-slate-800/60 dark:bg-[#0c1820]/60 dark:text-slate-400 sm:mt-3 sm:py-2 sm:text-xs">
            <span className="flex items-center gap-1">
              <Users className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              5 Marketplaces
            </span>
            <span className="h-3 w-px bg-slate-200 dark:bg-slate-700" />
            <span className="flex items-center gap-1">
              <Lock className="h-3 w-3 text-teal-600 dark:text-teal-400" />
              Secure Payments
            </span>
            <span className="h-3 w-px bg-slate-200 dark:bg-slate-700" />
            <span className="flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-amber-600 dark:text-amber-400" />
              Verified Trade
            </span>
          </div>
        </div>
      </main>

      <BecomeSellerModal
        isOpen={sellerJourneyOpen}
        initialSelectedMarkets={selectedMarkets}
        initialCountryCode={selectedCountryCode}
        initialStep="packages"
        onClose={() => {
          setSellerJourneyOpen(false);
          setSelected(null);
        }}
      />
    </div>
  );
}
