"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Menu, Search } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { openNavigationMenu } from "@/lib/navigation-menu-events";

const subscribeToHydration = () => () => {};

function timeOfDayGreeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/**
 * Mobile-only opening block: greeting, headline, and the page's search field
 * with a menu button. Search goes to the same destination the header search
 * used on the homepage, and the menu button opens the header's navigation
 * drawer (the mobile homepage header has no menu button of its own).
 */
export function MobileHomeIntro() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [query, setQuery] = useState("");

  // The auth client may restore a cached session before hydration. Render the
  // signed-out greeting first so server and first client markup are identical.
  const hasHydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  const firstName = hasHydrated ? session?.user?.name?.trim().split(/\s+/)[0] : undefined;
  // The greeting uses the viewer's clock, so it is only computed after hydration.
  const greeting = firstName ? `${timeOfDayGreeting(new Date().getHours())}, ${firstName}` : "Welcome to TradeEthiopia";

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    if (!q) return;
    router.push(`/global/products?q=${encodeURIComponent(q)}`);
  };

  return (
    <section aria-label="Search" className="px-4 pt-2 sm:px-6 sm:pt-5 lg:hidden">
      <p className="text-[13px] font-medium text-[#6b7570] sm:text-[14px]">{greeting}</p>
      <h1 className="mt-1.5 max-w-[15ch] text-[27px] font-bold leading-[1.14] tracking-[-0.02em] text-[#11181c] sm:max-w-none sm:text-[32px]">
        What does your business need today?
      </h1>

      <form onSubmit={handleSubmit} className="mt-5 flex items-center gap-2.5" role="search">
        {/* 16px input text stops iOS Safari from zooming the page on focus. */}
        <label className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-2xl border border-[#e6ebe8] bg-white px-4 shadow-[0_2px_10px_rgba(17,24,28,0.04)] transition focus-within:border-[#144f33] focus-within:ring-4 focus-within:ring-[#144f33]/10">
          <Search className="h-[18px] w-[18px] shrink-0 text-[#8e9893]" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search products, companies..."
            aria-label="Search products, companies, services"
            className="min-w-0 flex-1 bg-transparent text-[16px] text-[#11181c] outline-none placeholder:text-[14px] placeholder:text-[#8e9893]"
          />
        </label>
        {/* Opens the site navigation drawer (the header has no menu button on the mobile homepage). */}
        <button
          type="button"
          onClick={openNavigationMenu}
          aria-label="Open navigation menu"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#124b30] text-white shadow-[0_6px_16px_-6px_rgba(18,75,48,0.6)] transition hover:bg-[#18603e] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#144f33] focus-visible:ring-offset-2"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
