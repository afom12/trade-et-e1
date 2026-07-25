"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Globe2, Store, User } from "lucide-react";

const TABS = [
  { href: "/mydashboard/buyer", label: "Home", icon: Home, match: (p: string) => p === "/mydashboard/buyer" },
  { href: "/marketplace/b2b", label: "Global", icon: Globe2, match: (p: string) => p.startsWith("/marketplace/b2b") },
  { href: "/marketplace/local/wholesale", label: "Local", icon: Store, match: (p: string) => p.startsWith("/marketplace/local") },
  { href: "/account", label: "Account", icon: User, match: (p: string) => p.startsWith("/account") },
];

export function MobileBottomNav() {
  const pathname = usePathname() || "";

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/90 backdrop-blur-xl [padding-bottom:env(safe-area-inset-bottom)] dark:border-white/10 dark:bg-[#0b1120]/90 sm:hidden">
      <div className="mx-auto flex max-w-5xl items-stretch justify-around px-2">
        {TABS.map((tab) => {
          const active = tab.match(pathname);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className="flex flex-1 flex-col items-center gap-1 py-2.5 active:scale-95 transition-transform"
            >
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all ${
                  active
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30 scale-105"
                    : "text-slate-400 dark:text-slate-500"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span
                className={`text-[10px] font-semibold ${
                  active ? "text-blue-600 dark:text-blue-400" : "text-slate-400 dark:text-slate-500"
                }`}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
