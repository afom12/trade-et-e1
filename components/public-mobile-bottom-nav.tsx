"use client";

import { useSyncExternalStore } from "react";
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
  User,
  Building2,
  Handshake,
} from "lucide-react";

export function PublicMobileBottomNav() {
  const pathname = usePathname() || "";
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const mounted = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false
  );

  const isHomeActive = pathname === "/" || pathname === "/marketplace/b2b";
  const isCatalogActive = pathname.includes("/products") || pathname.includes("/global");
  const isRfqActive = pathname.includes("rfq") || pathname.includes("trade-leads");

  const isLoggedIn = mounted && Boolean(session?.user);

  const handleSellClick = () => {
    if (session?.user) {
      router.push("/mydashboard");
    } else {
      router.push("/sign-in?callbackUrl=/mydashboard");
    }
  };

  return (
    <nav
      aria-label="Public Mobile Bottom Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around border-t border-slate-200/80 bg-white/95 px-2 backdrop-blur-xl dark:border-white/10 dark:bg-[#0c182a]/95 lg:hidden"
    >
      {/* Tab 1: Home */}
      <Link
        href="/"
        className={`flex flex-1 flex-col items-center justify-center py-1 transition-colors ${
          isHomeActive
            ? "text-[#0d9488] dark:text-teal-400 font-extrabold"
            : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        }`}
      >
        <Home className="h-5 w-5" />
        <span className="mt-0.5 text-[10px] font-bold">Home</span>
      </Link>

      {/* Tab 2: Catalog */}
      <Link
        href="/marketplace/b2b/products"
        className={`flex flex-1 flex-col items-center justify-center py-1 transition-colors ${
          isCatalogActive
            ? "text-[#0d9488] dark:text-teal-400 font-extrabold"
            : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        }`}
      >
        <Package className="h-5 w-5" />
        <span className="mt-0.5 text-[10px] font-bold">Catalog</span>
      </Link>

      {/* Tab 3: Sell / Start Selling (Central Floating Gradient CTA Button for Guests & Companies) */}
      <button
        type="button"
        onClick={handleSellClick}
        className="group relative flex flex-col items-center justify-center"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full border-4 border-white bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white shadow-lg transition-transform active:scale-95 dark:border-[#0c182a]">
          <Store className="h-5 w-5" />
        </div>
        <span className="mt-0.5 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">
          Sell
        </span>
      </button>

      {/* Tab 4: Buying RFQs */}
      <Link
        href="/marketplace/b2b#latest-rfq"
        className={`flex flex-1 flex-col items-center justify-center py-1 transition-colors ${
          isRfqActive
            ? "text-[#0d9488] dark:text-teal-400 font-extrabold"
            : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        }`}
      >
        <FileText className="h-5 w-5" />
        <span className="mt-0.5 text-[10px] font-bold">RFQs</span>
      </Link>

      {/* Tab 5: Account / Sign In */}
      <Link
        href={isLoggedIn ? "/mydashboard" : "/sign-in"}
        suppressHydrationWarning
        className="flex flex-1 flex-col items-center justify-center py-1 text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
      >
        <User className="h-5 w-5" />
        <span className="mt-0.5 text-[10px] font-bold" suppressHydrationWarning>
          {isLoggedIn ? "Dashboard" : "Account"}
        </span>
      </Link>
    </nav>
  );
}
