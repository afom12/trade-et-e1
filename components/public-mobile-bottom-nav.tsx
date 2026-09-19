"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  FileText,
  Home,
  Package,
  Plus,
  Search,
  Store,
  LayoutDashboard,
  Building2,
  Handshake,
} from "lucide-react";
import { BecomeSellerModal } from "@/features/buyer-dashboard/components/become-seller-modal";

export function PublicMobileBottomNav() {
  const pathname = usePathname() || "";
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [sellModalOpen, setSellModalOpen] = useState(false);
  const mounted = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false
  );

  const isHomeActive = pathname === "/" || pathname === "/marketplace/b2b";
  const isCatalogActive = pathname.includes("/products") || pathname.includes("/global");
  const isRfqActive = pathname.includes("rfq") || pathname.includes("trade-leads");
  const isSellActive = sellModalOpen || pathname.includes("/onboarding") || pathname.includes("/seller");
  const isDashboardActive =
    pathname.startsWith("/mydashboard") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/account");

  const isLoggedIn = mounted && Boolean(session?.user);

  const handleSellClick = () => {
    setSellModalOpen(true);
  };

  return (
    <nav
      aria-label="Public Mobile Bottom Navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl shadow-[0_-4px_24px_rgba(0,0,0,0.06)] dark:border-white/10 dark:bg-[#0c182a]/95 lg:hidden"
    >
      <div className="flex h-16 items-center justify-around">
        {/* Tab 1: Home */}
        <Link
          href="/"
          className="group relative flex flex-1 flex-col items-center justify-center py-1 outline-none select-none"
        >
          {isHomeActive ? (
            <>
              <div className="relative flex h-11 w-11 items-center justify-center rounded-full bg-[#008751] text-white shadow-lg shadow-emerald-900/25 transition-all duration-300 -mt-3.5 transform active:scale-95">
                <Home className="h-5 w-5 text-white stroke-[2.2]" />
              </div>
              <span className="mt-0.5 text-[11px] font-bold text-[#008751] tracking-tight transition-colors">
                Home
              </span>
              <span className="h-0.5 w-6 rounded-full bg-[#008751] mt-0.5 transition-all duration-300" />
            </>
          ) : (
            <>
              <div className="relative flex h-7 w-7 items-center justify-center transition-transform duration-200 group-hover:scale-105 group-active:scale-90">
                <Home className="h-5 w-5 text-slate-500 stroke-[1.8] transition-colors group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-white" />
              </div>
              <span className="mt-0.5 text-[11px] font-medium text-slate-500 transition-colors group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-white">
                Home
              </span>
              <span className="h-0.5 w-6 rounded-full bg-transparent mt-0.5" />
            </>
          )}
        </Link>

        {/* Tab 2: Catalog */}
        <Link
          href="/marketplace/b2b/products"
          className="group relative flex flex-1 flex-col items-center justify-center py-1 outline-none select-none"
        >
          {isCatalogActive ? (
            <>
              <div className="relative flex h-11 w-11 items-center justify-center rounded-full bg-[#008751] text-white shadow-lg shadow-emerald-900/25 transition-all duration-300 -mt-3.5 transform active:scale-95">
                <Package className="h-5 w-5 text-white stroke-[2.2]" />
              </div>
              <span className="mt-0.5 text-[11px] font-bold text-[#008751] tracking-tight transition-colors">
                Catalog
              </span>
              <span className="h-0.5 w-6 rounded-full bg-[#008751] mt-0.5 transition-all duration-300" />
            </>
          ) : (
            <>
              <div className="relative flex h-7 w-7 items-center justify-center transition-transform duration-200 group-hover:scale-105 group-active:scale-90">
                <Package className="h-5 w-5 text-slate-500 stroke-[1.8] transition-colors group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-white" />
              </div>
              <span className="mt-0.5 text-[11px] font-medium text-slate-500 transition-colors group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-white">
                Catalog
              </span>
              <span className="h-0.5 w-6 rounded-full bg-transparent mt-0.5" />
            </>
          )}
        </Link>

        {/* Tab 3: Sell / Start Selling */}
        <button
          type="button"
          onClick={handleSellClick}
          aria-label="Sell on TradeEthiopia"
          className="group relative flex flex-1 flex-col items-center justify-center py-1 outline-none select-none"
        >
          {isSellActive ? (
            <>
              <div className="relative flex h-11 w-11 items-center justify-center rounded-full bg-[#008751] text-white shadow-lg shadow-emerald-900/25 transition-all duration-300 -mt-3.5 transform active:scale-95">
                <Store className="h-5 w-5 text-white stroke-[2.2]" />
              </div>
              <span className="mt-0.5 text-[11px] font-bold text-[#008751] tracking-tight transition-colors">
                Sell
              </span>
              <span className="h-0.5 w-6 rounded-full bg-[#008751] mt-0.5 transition-all duration-300" />
            </>
          ) : (
            <>
              <div className="relative flex h-7 w-7 items-center justify-center transition-transform duration-200 group-hover:scale-105 group-active:scale-90">
                <Store className="h-5 w-5 text-slate-500 stroke-[1.8] transition-colors group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-white" />
              </div>
              <span className="mt-0.5 text-[11px] font-medium text-slate-500 transition-colors group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-white">
                Sell
              </span>
              <span className="h-0.5 w-6 rounded-full bg-transparent mt-0.5" />
            </>
          )}
        </button>

        {/* Tab 4: Buying RFQs */}
        <Link
          href="/marketplace/b2b#latest-rfq"
          className="group relative flex flex-1 flex-col items-center justify-center py-1 outline-none select-none"
        >
          {isRfqActive ? (
            <>
              <div className="relative flex h-11 w-11 items-center justify-center rounded-full bg-[#008751] text-white shadow-lg shadow-emerald-900/25 transition-all duration-300 -mt-3.5 transform active:scale-95">
                <FileText className="h-5 w-5 text-white stroke-[2.2]" />
              </div>
              <span className="mt-0.5 text-[11px] font-bold text-[#008751] tracking-tight transition-colors">
                RFQs
              </span>
              <span className="h-0.5 w-6 rounded-full bg-[#008751] mt-0.5 transition-all duration-300" />
            </>
          ) : (
            <>
              <div className="relative flex h-7 w-7 items-center justify-center transition-transform duration-200 group-hover:scale-105 group-active:scale-90">
                <FileText className="h-5 w-5 text-slate-500 stroke-[1.8] transition-colors group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-white" />
              </div>
              <span className="mt-0.5 text-[11px] font-medium text-slate-500 transition-colors group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-white">
                RFQs
              </span>
              <span className="h-0.5 w-6 rounded-full bg-transparent mt-0.5" />
            </>
          )}
        </Link>

        {/* Tab 5: Dashboard */}
        <Link
          href={isLoggedIn ? "/mydashboard" : "/sign-in?callbackUrl=%2Fmydashboard"}
          suppressHydrationWarning
          className="group relative flex flex-1 flex-col items-center justify-center py-1 outline-none select-none"
        >
          {isDashboardActive ? (
            <>
              <div className="relative flex h-11 w-11 items-center justify-center rounded-full bg-[#008751] text-white shadow-lg shadow-emerald-900/25 transition-all duration-300 -mt-3.5 transform active:scale-95">
                <LayoutDashboard className="h-5 w-5 text-white stroke-[2.2]" />
              </div>
              <span className="mt-0.5 text-[11px] font-bold text-[#008751] tracking-tight transition-colors">
                Dashboard
              </span>
              <span className="h-0.5 w-6 rounded-full bg-[#008751] mt-0.5 transition-all duration-300" />
            </>
          ) : (
            <>
              <div className="relative flex h-7 w-7 items-center justify-center transition-transform duration-200 group-hover:scale-105 group-active:scale-90">
                <LayoutDashboard className="h-5 w-5 text-slate-500 stroke-[1.8] transition-colors group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-white" />
              </div>
              <span className="mt-0.5 text-[11px] font-medium text-slate-500 transition-colors group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-white" suppressHydrationWarning>
                Dashboard
              </span>
              <span className="h-0.5 w-6 rounded-full bg-transparent mt-0.5" />
            </>
          )}
        </Link>
      </div>

      <BecomeSellerModal
        isOpen={sellModalOpen}
        onClose={() => setSellModalOpen(false)}
      />
    </nav>
  );
}
