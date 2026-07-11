"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  LayoutGrid,
  ShoppingCart,
  MessageCircle,
  User,
} from "lucide-react";

const tabs = [
  { icon: Home, label: "Home", href: "/", badge: 0 },
  { icon: LayoutGrid, label: "Categories", href: "/categories", badge: 0 },
  { icon: ShoppingCart, label: "Cart", href: "/cart", badge: 2 },
  { icon: MessageCircle, label: "Messages", href: "/messages", badge: 5 },
  { icon: User, label: "Account", href: "/account", badge: 0 },
];

export function MobileBottomTabBar() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 inset-x-0 z-50 border-t border-gray-200 bg-white lg:hidden">
      <div className="flex items-center justify-around py-2">
        {tabs.map((tab) => {
          const isActive = pathname === tab.href;
          return (
            <Link
              key={tab.label}
              href={tab.href}
              className={`relative flex flex-col items-center gap-0.5 px-3 py-1 transition ${
                isActive ? "text-[#1a6b3c]" : "text-gray-400"
              }`}
            >
              <div className="relative">
                <tab.icon
                  className={`h-5 w-5 ${
                    isActive ? "text-[#1a6b3c]" : "text-gray-400"
                  }`}
                />
                {tab.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                    {tab.badge}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] font-medium ${
                  isActive ? "text-[#1a6b3c]" : "text-gray-400"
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
  );
}
