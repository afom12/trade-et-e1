"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Globe, MapPin, Compass, Package, ChevronDown, Lock, Handshake, Building2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type MarketplaceScope = "local" | "local_b2b" | "b2b" | "africa" | "global" | "china";

const scopes: {
  key: MarketplaceScope;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  href: string;
  disabled?: boolean;
}[] = [
  {
    key: "local",
    label: "Local Market",
    icon: MapPin,
    color: "text-emerald-500 bg-emerald-500/10",
    href: "/marketplace/local/products",
  },
  {
    key: "b2b",
    label: "International B2B",
    icon: Handshake,
    color: "text-purple-500 bg-purple-500/10",
    href: "/marketplace/b2b/products",
  },
  {
    key: "local_b2b",
    label: "Local B2B Market",
    icon: Building2,
    color: "text-teal-600 bg-teal-500/10",
    href: "/marketplace/local/wholesale/products",
  },
  {
    key: "africa",
    label: "African Market",
    icon: Compass,
    color: "text-amber-500 bg-amber-500/10",
    href: "/marketplace/africa/products",
  },
  {
    key: "global",
    label: "Global Market",
    icon: Globe,
    color: "text-blue-500 bg-blue-500/10",
    href: "/global/products",
  },
  {
    key: "china",
    label: "China Marketplace",
    icon: Package,
    color: "text-rose-500 bg-rose-500/10",
    href: "/china",
    disabled: true,
  },
];

/** Determine the marketplace scope implied by the current route, if any. */
function scopeFromPathname(pathname: string | null): MarketplaceScope | null {
  if (!pathname) return null;
  if (pathname.startsWith("/marketplace/local/wholesale")) return "local_b2b";
  if (pathname.startsWith("/marketplace/local")) return "local";
  if (pathname.startsWith("/marketplace/b2b") || pathname.startsWith("/b2b")) return "b2b";
  if (pathname.startsWith("/marketplace/africa")) return "africa";
  if (pathname.startsWith("/global")) return "global";
  if (pathname.startsWith("/china")) return "china";
  return null;
}

export function MarketplaceSwitcher() {
  const router = useRouter();
  const pathname = usePathname();
  const routeScope = scopeFromPathname(pathname);
  const [storedScope, setStoredScope] = useState<MarketplaceScope>("local");

  useEffect(() => {
    // Read the last manually-selected marketplace scope from cookies (used only
    // as a fallback when the current route doesn't itself imply a scope).
    const cookieValue = document.cookie
      .split("; ")
      .find((row) => row.startsWith("active_marketplace="))
      ?.split("=")[1] as MarketplaceScope;

    if (cookieValue && ["local", "africa", "global", "b2b", "china"].includes(cookieValue)) {
      setStoredScope(cookieValue);
    }
  }, []);

  // The route the user is actually on always wins over the stored cookie, so the
  // switcher never shows a stale scope while browsing a different marketplace.
  const activeScope = routeScope ?? storedScope;

  const handleScopeChange = (scope: MarketplaceScope) => {
    const target = scopes.find((s) => s.key === scope);
    if (!target || target.disabled) return;
    // eslint-disable-next-line react-hooks/immutability
    document.cookie = `active_marketplace=${scope}; path=/; max-age=31536000; SameSite=Lax`;
    router.push(target.href);
  };

  const active = scopes.find((s) => s.key === activeScope) || scopes[0];
  const ActiveIcon = active.icon;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 focus:outline-none dark:border-white/10 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800/80"
          id="marketplace-switcher-button"
        >
          <span className={`inline-flex h-6 w-6 items-center justify-center rounded-lg ${active.color}`}>
            <ActiveIcon className="h-4 w-4" />
          </span>
          <span className="inline text-xs sm:text-sm font-bold whitespace-nowrap text-slate-800 dark:text-slate-100">{active.label}</span>
          <ChevronDown className="h-4 w-4 text-slate-400" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-white/10 dark:bg-[#151922]"
      >
        {scopes.map((scope) => {
          const Icon = scope.icon;
          const isSelected = scope.key === activeScope;
          return (
            <DropdownMenuItem
              key={scope.key}
              disabled={scope.disabled}
              onClick={() => handleScopeChange(scope.key)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                scope.disabled
                  ? "cursor-not-allowed opacity-50"
                  : "cursor-pointer"
              } ${
                isSelected
                  ? "bg-slate-100 text-slate-900 dark:bg-white/10 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <span className={`inline-flex h-6 w-6 items-center justify-center rounded-lg ${scope.color}`}>
                <Icon className="h-4 w-4" />
              </span>
              <span className="flex-1">{scope.label}</span>
              {scope.disabled ? (
                <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:bg-white/10 dark:text-slate-400">
                  <Lock className="h-2.5 w-2.5" />
                  Soon
                </span>
              ) : null}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
