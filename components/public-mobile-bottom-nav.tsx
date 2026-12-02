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
          <div className="relative flex h-7 w-7 items-center justify-center transition-transform duration-200 group-hover:scale-105 group-active:scale-90">
            <Home
              className={`h-5 w-5 transition-colors ${
                isHomeActive
                  ? "text-[#008751] dark:text-emerald-400 stroke-[2.3]"
                  : "text-slate-500 dark:text-slate-400 stroke-[1.8] group-hover:text-slate-800 dark:group-hover:text-slate-200"
              }`}
            />
          </div>
          <span
            className={`mt-0.5 text-[11px] tracking-tight transition-colors ${
              isHomeActive
                ? "font-semibold text-[#008751] dark:text-emerald-400"
                : "font-normal text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200"
            }`}
          >
            Home
          </span>
          <span
            className={`h-1 w-1 rounded-full mt-0.5 transition-all duration-200 ${
              isHomeActive ? "bg-[#008751] dark:bg-emerald-400" : "bg-transparent"
            }`}
          />
        </Link>

        {/* Tab 2: Catalog */}
        <Link
          href="/marketplace/b2b/products"
          className="group relative flex flex-1 flex-col items-center justify-center py-1 outline-none select-none"
        >
          <div className="relative flex h-7 w-7 items-center justify-center transition-transform duration-200 group-hover:scale-105 group-active:scale-90">
            <Package
              className={`h-5 w-5 transition-colors ${
                isCatalogActive
                  ? "text-[#008751] dark:text-emerald-400 stroke-[2.3]"
                  : "text-slate-500 dark:text-slate-400 stroke-[1.8] group-hover:text-slate-800 dark:group-hover:text-slate-200"
              }`}
            />
          </div>
          <span
            className={`mt-0.5 text-[11px] tracking-tight transition-colors ${
              isCatalogActive
                ? "font-semibold text-[#008751] dark:text-emerald-400"
                : "font-normal text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200"
            }`}
          >
            Catalog
          </span>
          <span
            className={`h-1 w-1 rounded-full mt-0.5 transition-all duration-200 ${
              isCatalogActive ? "bg-[#008751] dark:bg-emerald-400" : "bg-transparent"
            }`}
          />
        </Link>

        {/* Tab 3: Sell Hub */}
        <button
          type="button"
          onClick={handleSellClick}
          aria-label="Sell on TradeEthiopia"
          className="group relative flex flex-1 flex-col items-center justify-center py-1 outline-none select-none cursor-pointer"
        >
          <div className="relative flex h-7 w-7 items-center justify-center transition-transform duration-200 group-hover:scale-105 group-active:scale-90">
            <Store
              className={`h-5 w-5 transition-colors ${
                isSellActive
                  ? "text-[#008751] dark:text-emerald-400 stroke-[2.3]"
                  : "text-slate-500 dark:text-slate-400 stroke-[1.8] group-hover:text-slate-800 dark:group-hover:text-slate-200"
              }`}
            />
          </div>
          <span
            className={`mt-0.5 text-[11px] tracking-tight transition-colors ${
              isSellActive
                ? "font-semibold text-[#008751] dark:text-emerald-400"
                : "font-normal text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200"
            }`}
          >
            Sell Hub
          </span>
          <span
            className={`h-1 w-1 rounded-full mt-0.5 transition-all duration-200 ${
              isSellActive ? "bg-[#008751] dark:bg-emerald-400" : "bg-transparent"
            }`}
          />
        </button>

        {/* Tab 4: Buying RFQs */}
        <Link
          href="/marketplace/b2b#latest-rfq"
          className="group relative flex flex-1 flex-col items-center justify-center py-1 outline-none select-none"
        >
          <div className="relative flex h-7 w-7 items-center justify-center transition-transform duration-200 group-hover:scale-105 group-active:scale-90">
            <FileText
              className={`h-5 w-5 transition-colors ${
                isRfqActive
                  ? "text-[#008751] dark:text-emerald-400 stroke-[2.3]"
                  : "text-slate-500 dark:text-slate-400 stroke-[1.8] group-hover:text-slate-800 dark:group-hover:text-slate-200"
              }`}
            />
          </div>
          <span
            className={`mt-0.5 text-[11px] tracking-tight transition-colors ${
              isRfqActive
                ? "font-semibold text-[#008751] dark:text-emerald-400"
                : "font-normal text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200"
            }`}
          >
            RFQs
          </span>
          <span
            className={`h-1 w-1 rounded-full mt-0.5 transition-all duration-200 ${
              isRfqActive ? "bg-[#008751] dark:bg-emerald-400" : "bg-transparent"
            }`}
          />
        </Link>

        {/* Tab 5: Dashboard */}
        <Link
          href={isLoggedIn ? "/mydashboard" : "/sign-in?callbackUrl=%2Fmydashboard"}
          suppressHydrationWarning
          className="group relative flex flex-1 flex-col items-center justify-center py-1 outline-none select-none"
        >
          <div className="relative flex h-7 w-7 items-center justify-center transition-transform duration-200 group-hover:scale-105 group-active:scale-90">
            {isLoggedIn && session?.user ? (
              <div
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold border ${
                  isDashboardActive
                    ? "bg-[#008751] text-white border-[#008751]"
                    : "bg-slate-800 text-white border-slate-700 dark:bg-slate-700"
                }`}
              >
                {(session.user.name || session.user.email || "U")[0].toUpperCase()}
              </div>
            ) : (
              <LayoutDashboard
                className={`h-5 w-5 transition-colors ${
                  isDashboardActive
                    ? "text-[#008751] dark:text-emerald-400 stroke-[2.3]"
                    : "text-slate-500 dark:text-slate-400 stroke-[1.8] group-hover:text-slate-800 dark:group-hover:text-slate-200"
                }`}
              />
            )}
          </div>
          <span
            className={`mt-0.5 text-[11px] tracking-tight transition-colors ${
              isDashboardActive
                ? "font-semibold text-[#008751] dark:text-emerald-400"
                : "font-normal text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200"
            }`}
            suppressHydrationWarning
          >
            Dashboard
          </span>
          <span
            className={`h-1 w-1 rounded-full mt-0.5 transition-all duration-200 ${
              isDashboardActive ? "bg-[#008751] dark:bg-emerald-400" : "bg-transparent"
            }`}
          />
        </Link>
      </div>

      <BecomeSellerModal
        isOpen={sellModalOpen}
        onClose={() => setSellModalOpen(false)}
      />
    </nav>
  );
}
