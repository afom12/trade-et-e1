"use client";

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

const tabs = [
  { icon: Home, label: "Home", href: "/", protected: false },
  { icon: LayoutGrid, label: "Categories", href: "/categories", protected: false },
  { icon: Store, label: "Sell", href: "/onboarding/international-b2b", protected: true },
  { icon: MessageCircle, label: "Messages", href: "/messages", protected: true },
  { icon: User, label: "Account", href: "/account", protected: true },
];

export function MobileBottomTabBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = authClient.useSession();

  const handleTabClick = (e: React.MouseEvent, tab: (typeof tabs)[0]) => {
    if (tab.protected && !session?.user) {
      e.preventDefault();
      router.push(`/sign-in?callbackUrl=${encodeURIComponent(tab.href)}`);
    }
  };

  return (
    <nav className="fixed bottom-0 inset-x-0 z-50 border-t border-gray-200 bg-white lg:hidden">
      <div className="flex items-center justify-around py-2">
        {tabs.map((tab) => {
          const isActive = pathname === tab.href;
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
  );
}
