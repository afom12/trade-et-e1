"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  Home,
  LayoutGrid,
  Store,
  MessageCircle,
  User,
} from "lucide-react";
import { CategoriesSheet } from "@/features/home/components/categories-sheet";

const tabs = [
  { icon: Home, label: "Home", href: "/", protected: false, action: null as null | "categories" },
  { icon: LayoutGrid, label: "Categories", href: "/marketplace/local/products", protected: false, action: "categories" as const },
  { icon: Store, label: "Sell", href: "/mydashboard", protected: true, action: null },
  { icon: MessageCircle, label: "Messages", href: "/messages", protected: true, action: null },
  { icon: User, label: "Account", href: "/account", protected: true, action: null },
];

export function MobileBottomTabBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  const handleTabClick = (e: React.MouseEvent, tab: (typeof tabs)[0]) => {
    if (tab.action === "categories") {
      e.preventDefault();
      setCategoriesOpen(true);
      return;
    }
    if (tab.protected && !session?.user) {
      e.preventDefault();
      router.push(`/sign-in?callbackUrl=${encodeURIComponent(tab.href)}`);
    }
  };

  return (
    <>
      <nav className="fixed bottom-0 inset-x-0 z-50 border-t border-gray-200 bg-white lg:hidden">
        <div className="flex items-center justify-around py-2">
          {tabs.map((tab) => {
            const isActive = tab.action === "categories" ? categoriesOpen : pathname === tab.href;
            return (
              <Link
                key={tab.label}
                href={tab.href}
                onClick={(e) => handleTabClick(e, tab)}
                className={`relative flex flex-col items-center gap-0.5 px-3 py-1 transition ${
                  isActive ? "text-[#15803d]" : "text-gray-400"
                }`}
              >
                <div className="relative">
                  <tab.icon
                    className={`h-5 w-5 ${
                      isActive ? "text-[#15803d]" : "text-gray-400"
                    }`}
                  />
                </div>
                <span
                  className={`text-[10px] font-medium ${
                    isActive ? "text-[#15803d]" : "text-gray-400"
                  }`}
                >
                  {tab.label}
                </span>
              </Link>
            );
          })}
        </div>
        {/* Safe area for iOS devices */}
        <div className="h-[env(safe-area-inset-bottom)]" />
      </nav>

      <CategoriesSheet open={categoriesOpen} onClose={() => setCategoriesOpen(false)} />
    </>
  );
}
