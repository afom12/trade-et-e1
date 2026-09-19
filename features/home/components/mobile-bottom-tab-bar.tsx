"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  Home,
  LayoutGrid,
  Store,
  MessageCircle,
  LayoutDashboard,
} from "lucide-react";
import { CategoriesSheet } from "@/features/home/components/categories-sheet";
import { BecomeSellerModal } from "@/features/buyer-dashboard/components/become-seller-modal";
import { useUnreadMessageCount } from "@/hooks/use-unread-message-count";
import { formatUnreadMessageCount } from "@/lib/message-count";

const tabs = [
  { icon: Home, label: "Home", href: "/", protected: false, action: null as null | "categories" | "sell", badge: null },
  { icon: LayoutGrid, label: "Categories", href: "/marketplace/local/products", protected: false, action: "categories" as const, badge: null },
  { icon: Store, label: "Sell", href: "/onboarding/international-b2b", protected: false, action: "sell" as const, badge: null },
  { icon: MessageCircle, label: "Messages", href: "/messages", protected: true, action: null, badge: null },
  { icon: LayoutDashboard, label: "Dashboard", href: "/mydashboard", protected: true, action: null, badge: null },
];

export function MobileBottomTabBar() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [sellModalOpen, setSellModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const unreadMessageCount = useUnreadMessageCount(Boolean(session?.user));

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMounted(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  // Auto-close categories sheet whenever page changes
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setCategoriesOpen(false);
  }

  const isTabActive = (tab: (typeof tabs)[0]) => {
    if (tab.action === "categories") {
      return categoriesOpen;
    }
    if (tab.label === "Home") {
      return !categoriesOpen && (pathname === "/" || pathname === "/marketplace/b2b" || pathname === "/marketplace/local");
    }
    if (tab.label === "Categories") {
      return categoriesOpen;
    }
    if (tab.label === "Sell" || tab.action === "sell") {
      return sellModalOpen || pathname.includes("/onboarding") || pathname.includes("/seller");
    }
    if (tab.label === "Messages") {
      return pathname.startsWith("/messages");
    }
    if (tab.label === "Dashboard" || tab.label === "Account") {
      return (
        pathname.startsWith("/mydashboard") ||
        pathname.startsWith("/dashboard") ||
        pathname.startsWith("/account")
      );
    }
    return pathname === tab.href;
  };

  const handleTabClick = (e: React.MouseEvent, tab: (typeof tabs)[0]) => {
    if (tab.action === "categories") {
      e.preventDefault();
      setCategoriesOpen((prev) => !prev);
      return;
    }
    if (tab.action === "sell") {
      e.preventDefault();
      setSellModalOpen(true);
      return;
    }
    if (tab.protected && !session?.user) {
      e.preventDefault();
      router.push(`/sign-in?callbackUrl=${encodeURIComponent(tab.href)}`);
    }
  };

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        data-hydrated={mounted ? "true" : "false"}
        className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200/90 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl shadow-[0_-4px_24px_rgba(0,0,0,0.06)] lg:hidden"
      >
        <div className="flex h-16 items-center justify-around">
          {tabs.map((tab) => {
            const isActive = isTabActive(tab);
            const Icon = tab.icon;
            const content = (
              <>
                {isActive ? (
                  <>
                    <div className="relative flex h-11 w-11 items-center justify-center rounded-full bg-[#008751] text-white shadow-lg shadow-emerald-900/25 transition-all duration-300 -mt-3.5 transform active:scale-95">
                      <Icon className="h-5 w-5 text-white stroke-[2.2]" />
                      {tab.label === "Messages" && unreadMessageCount > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ef4444] px-1 text-[9px] font-black text-white border-2 border-white shadow-xs">
                          {formatUnreadMessageCount(unreadMessageCount)}
                        </span>
                      )}
                    </div>
                    <span className="mt-0.5 text-[11px] font-bold text-[#008751] tracking-tight transition-colors">
                      {tab.label}
                    </span>
                    <span className="h-0.5 w-6 rounded-full bg-[#008751] mt-0.5 transition-all duration-300" />
                  </>
                ) : (
                  <>
                    <div className="relative flex h-7 w-7 items-center justify-center transition-transform duration-200 group-hover:scale-105 group-active:scale-90">
                      <Icon className="h-5 w-5 text-slate-500 stroke-[1.8] transition-colors group-hover:text-slate-800" />
                      {tab.label === "Messages" && unreadMessageCount > 0 && (
                        <span className="absolute -top-1 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ef4444] px-1 text-[9px] font-black text-white shadow-xs">
                          {formatUnreadMessageCount(unreadMessageCount)}
                        </span>
                      )}
                    </div>
                    <span className="mt-0.5 text-[11px] font-medium text-slate-500 transition-colors group-hover:text-slate-800">
                      {tab.label}
                    </span>
                    <span className="h-0.5 w-6 rounded-full bg-transparent mt-0.5" />
                  </>
                )}
              </>
            );

            if (tab.action === "categories" || tab.action === "sell") {
              return (
                <button
                  key={tab.label}
                  type="button"
                  onClick={(e) => handleTabClick(e, tab)}
                  aria-label={tab.action === "categories" ? "Browse categories" : "Sell on TradeEthiopia"}
                  className="group relative flex flex-1 flex-col items-center justify-center py-1 outline-none select-none cursor-pointer"
                >
                  {content}
                </button>
              );
            }

            return (
              <Link
                key={tab.label}
                href={tab.href}
                onClick={(e) => handleTabClick(e, tab)}
                className="group relative flex flex-1 flex-col items-center justify-center py-1 outline-none select-none"
              >
                {content}
              </Link>
            );
          })}
        </div>
        {/* Safe area for iOS devices */}
        <div className="h-[env(safe-area-inset-bottom)]" />
      </nav>

      <CategoriesSheet open={categoriesOpen} onClose={() => setCategoriesOpen(false)} />
      <BecomeSellerModal isOpen={sellModalOpen} onClose={() => setSellModalOpen(false)} />
    </>
  );
}
