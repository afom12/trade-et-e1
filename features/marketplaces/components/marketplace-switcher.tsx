"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Globe, MapPin, Compass, Package, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type MarketplaceScope = "local" | "africa" | "global" | "china";

const scopes: { key: MarketplaceScope; label: string; icon: React.ComponentType<{ className?: string }>; color: string }[] = [
  {
    key: "local",
    label: "Local Marketplace",
    icon: MapPin,
    color: "text-emerald-500 bg-emerald-500/10",
  },
  {
    key: "africa",
    label: "Africa Marketplace",
    icon: Compass,
    color: "text-amber-500 bg-amber-500/10",
  },
  {
    key: "global",
    label: "Global Marketplace",
    icon: Globe,
    color: "text-blue-500 bg-blue-500/10",
  },
  {
    key: "china",
    label: "China Marketplace",
    icon: Package,
    color: "text-rose-500 bg-rose-500/10",
  },
];

export function MarketplaceSwitcher() {
  const router = useRouter();
  const [activeScope, setActiveScope] = useState<MarketplaceScope>("local");

  useEffect(() => {
    // Read the active marketplace scope from cookies
    const cookieValue = document.cookie
      .split("; ")
      .find((row) => row.startsWith("active_marketplace="))
      ?.split("=")[1] as MarketplaceScope;

    if (cookieValue && ["local", "africa", "global", "china"].includes(cookieValue)) {
      setActiveScope(cookieValue);
    }
  }, []);

  const handleScopeChange = (scope: MarketplaceScope) => {
    setActiveScope(scope);
    // Set cookie valid for 1 year
    // eslint-disable-next-line react-hooks/immutability
    document.cookie = `active_marketplace=${scope}; path=/; max-age=31536000; SameSite=Lax`;
    router.refresh();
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
          <span className="hidden sm:inline">{active.label}</span>
          <ChevronDown className="h-4 w-4 text-slate-400" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-white/10 dark:bg-[#151922]"
      >
        {scopes.map((scope) => {
          const Icon = scope.icon;
          const isSelected = scope.key === activeScope;
          return (
            <DropdownMenuItem
              key={scope.key}
              onClick={() => handleScopeChange(scope.key)}
              className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isSelected
                  ? "bg-slate-100 text-slate-900 dark:bg-white/10 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <span className={`inline-flex h-6 w-6 items-center justify-center rounded-lg ${scope.color}`}>
                <Icon className="h-4 w-4" />
              </span>
              <span>{scope.label}</span>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
