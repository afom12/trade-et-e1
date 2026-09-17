"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  X,
  Store,
  Globe,
  Handshake,
  ChevronRight,
  ArrowUpRight,
  Building2,
  Search,
  Sparkles,
  PackageCheck,
} from "lucide-react";
import {
  type MarketplaceKey,
  getMarketplaceCategories,
  getCategoryHref,
  MARKETPLACE_META,
} from "@/features/marketplaces/data/marketplace-categories";
import { resolveLocalB2BCategory } from "@/lib/marketplace-product-categories";

const MARKETPLACE_TABS: { key: MarketplaceKey; label: string; icon: LucideIcon }[] = [
  { key: "b2b", label: "Intl B2B", icon: Handshake },
  { key: "local_b2b", label: "Local B2B", icon: Building2 },
  { key: "local", label: "Local", icon: Store },
  { key: "global", label: "Global", icon: Globe },
  { key: "africa", label: "Africa", icon: Globe },
];

function detectMarketplace(pathname: string | null): MarketplaceKey {
  if (!pathname) return "b2b";
  if (pathname.includes("/local/wholesale") || pathname.includes("scope=local")) return "local_b2b";
  if (pathname.startsWith("/marketplace/b2b") || pathname.startsWith("/b2b") || pathname.startsWith("/suppliers")) return "b2b";
  if (pathname.startsWith("/marketplace/local")) return "local";
  if (pathname.startsWith("/global")) return "global";
  if (pathname.startsWith("/marketplace/africa")) return "africa";
  return "b2b";
}

/** Mirrors the raw-category mapping used by /marketplace/local/products so counts stay accurate. */
function mapJijiCategory(raw: string): string {
  if (raw === "Vehicles") return "Vehicles";
  if (raw === "Mobile Phones" || raw === "Electronics") return "Electronics";
  if (raw === "Real Estate") return "Real Estate";
  if (raw === "Furniture") return "Furniture & Decor";
  if (raw === "Fashion") return "Fashion & Apparel";
  return "Electronics";
}

interface CategoriesSheetProps {
  open: boolean;
  onClose: () => void;
}

export function CategoriesSheet({ open, onClose }: CategoriesSheetProps) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [activeMarketplace, setActiveMarketplace] = useState<MarketplaceKey>(() => detectMarketplace(pathname));
  const [searchQuery, setSearchQuery] = useState("");
  const [localProductCategories, setLocalProductCategories] = useState<string[]>([]);
  const [localB2BProducts, setLocalB2BProducts] = useState<{ category?: string | null; title?: string | null; description?: string | null }[]>([]);
  const [b2bCategoryCounts, setB2bCategoryCounts] = useState<Record<string, number>>({});
  const [b2bTotal, setB2bTotal] = useState<number>(0);

  // Swipe-to-dismiss gesture state
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const touchStartY = useRef<number | null>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setMounted(true);
      if (window.location.search.includes("scope=local")) setActiveMarketplace("local_b2b");
    });
    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);

  // Lock body scroll while sheet is open
  useEffect(() => {
    if (!open) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [open]);

  // Dismiss on Escape key
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  // Sync active marketplace and reset swipe state when opened or route changes
  const [prevOpen, setPrevOpen] = useState(open);
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (open && (!prevOpen || prevPathname !== pathname)) {
    setPrevOpen(open);
    setPrevPathname(pathname);
    setActiveMarketplace(detectMarketplace(pathname));
    setSearchQuery("");
    setDragOffsetY(0);
  } else if (!open && prevOpen) {
    setPrevOpen(false);
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const currentY = e.touches[0].clientY;
    const deltaY = currentY - touchStartY.current;
    if (deltaY > 0) {
      // Pull down gesture with smooth resistance
      setDragOffsetY(deltaY);
    }
  };

  const handleTouchEnd = () => {
    if (dragOffsetY > 65) {
      onClose();
    }
    setDragOffsetY(0);
    touchStartY.current = null;
  };

  // Fetch live B2B and Local category statistics safely when sheet is opened
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const loadCounts = async () => {
      try {
        const b2bRes = await fetch("/api/admin/products?status=Approved&includeCategoryCounts=true");
        if (b2bRes.ok) {
          const contentType = b2bRes.headers.get("content-type");
          if (contentType && contentType.includes("application/json")) {
            const data = await b2bRes.json().catch(() => null);
            if (!cancelled && data && data.categoryCounts && typeof data.categoryCounts === "object") {
              setB2bCategoryCounts(data.categoryCounts);
              if (typeof data.categoryTotal === "number") {
                setB2bTotal(data.categoryTotal);
              } else if (typeof data.total === "number") {
                setB2bTotal(data.total);
              }
            }
          }
        }
      } catch {
        // Silently ignore network or abort errors
      }

      try {
        const localRes = await fetch("/api/admin/local-products?status=Approved&limit=40");
        if (localRes.ok) {
          const contentType = localRes.headers.get("content-type");
          if (contentType && contentType.includes("application/json")) {
            const data = await localRes.json().catch(() => null);
            if (!cancelled && data && Array.isArray(data.products)) {
              const b2cItems = data.products.filter((p: { track?: string }) => p.track !== "B2B_WHOLESALE");
              const b2bItems = data.products.filter((p: { track?: string }) => p.track === "B2B_WHOLESALE");
              setLocalProductCategories(b2cItems.map((item: { category: string }) => item.category));
              setLocalB2BProducts(b2bItems);
            }
          }
        }
      } catch {
        // Silently ignore network or abort errors
      }
    };

    loadCounts();

    return () => {
      cancelled = true;
    };
  }, [open]);

  const localCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    localProductCategories.forEach((category) => {
      const id = mapJijiCategory(category);
      counts[id] = (counts[id] || 0) + 1;
    });
    return counts;
  }, [localProductCategories]);

  const localB2BCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    localB2BProducts.forEach((p) => {
      const cat = resolveLocalB2BCategory(p);
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return counts;
  }, [localB2BProducts]);

  const rawCategories = getMarketplaceCategories(activeMarketplace);
  const meta = MARKETPLACE_META[activeMarketplace];

  // Filter categories by user search query
  const categories = useMemo(() => {
    if (!searchQuery.trim()) return rawCategories;
    const q = searchQuery.toLowerCase().trim();
    return rawCategories.filter(
      (cat) => cat.label.toLowerCase().includes(q) || cat.id.toLowerCase().includes(q)
    );
  }, [rawCategories, searchQuery]);

  // Resolve count per category
  const getCountFor = (catId: string, catLabel: string) => {
    if (activeMarketplace === "b2b") {
      return b2bCategoryCounts[catId] ?? b2bCategoryCounts[catLabel] ?? null;
    }
    if (activeMarketplace === "local_b2b") {
      return localB2BCounts[catId] ?? localB2BCounts[catLabel] ?? null;
    }
    if (activeMarketplace === "local") {
      return localCounts[catId] ?? null;
    }
    return null;
  };

  const totalMarketplaceCount =
    activeMarketplace === "b2b"
      ? b2bTotal || Object.values(b2bCategoryCounts).reduce((a, b) => a + b, 0)
      : activeMarketplace === "local_b2b"
        ? localB2BProducts.length
        : activeMarketplace === "local"
          ? localProductCategories.length
          : null;

  if (!mounted && !open) {
    return null;
  }

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-[95] bg-slate-950/60 backdrop-blur-[3px] transition-opacity duration-300 lg:hidden ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none invisible"
        }`}
      />

      {/* Rolling-up Sheet */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Browse categories"
        style={dragOffsetY > 0 ? { transform: `translateY(${dragOffsetY}px)`, transition: "none" } : undefined}
        className={`fixed inset-x-0 bottom-0 z-[96] flex max-h-[88vh] flex-col overflow-hidden rounded-t-[2rem] bg-white shadow-[0_-8px_40px_rgba(0,0,0,0.22)] transition-transform duration-300 ease-out lg:hidden ${
          open ? "translate-y-0 pointer-events-auto" : "translate-y-full pointer-events-none invisible"
        }`}
      >
        {/* Drag handle & Header swipe area */}
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="flex flex-col flex-shrink-0 cursor-grab active:cursor-grabbing select-none"
        >
          {/* Drag handle */}
          <div className="flex justify-center bg-white pt-3 pb-1">
            <span className="h-1.5 w-12 rounded-full bg-slate-300 transition-colors hover:bg-slate-400" />
          </div>

          {/* Header */}
          <div className="flex items-center justify-between px-4 pb-2.5">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black text-[#0c244b]">Browse Categories</h2>
                <span
                  className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider text-white"
                  style={{ backgroundColor: meta.accent }}
                >
                  {meta.badge}
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-400">
                Select a marketplace &amp; tap any category to view products
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close categories"
              className="flex h-10 w-10 min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 active:scale-90 transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Marketplace tab-switcher */}
        <div className="flex flex-shrink-0 gap-1.5 px-4 pb-2.5">
          {MARKETPLACE_TABS.map((tab) => {
            const isActive = activeMarketplace === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveMarketplace(tab.key);
                  setSearchQuery("");
                }}
                className={`flex flex-1 flex-col items-center justify-center gap-1 rounded-2xl border py-2 text-center active:scale-95 transition-all duration-200 ${
                  isActive
                    ? "text-white border-transparent shadow-md font-black"
                    : "text-slate-600 border-slate-200/90 bg-slate-50/60 hover:bg-white font-bold"
                }`}
                style={isActive ? { backgroundColor: MARKETPLACE_META[tab.key].accent } : undefined}
              >
                <tab.icon className={`h-4 w-4 ${isActive ? "text-white" : "text-slate-500"}`} />
                <span className="text-[9px] leading-tight">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Instant Category Search Bar */}
        <div className="px-4 pb-2.5 flex-shrink-0">
          <div className="relative flex items-center">
            <Search className="absolute left-3 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${meta.label} categories...`}
              className="w-full h-8.5 rounded-xl border border-slate-200 bg-slate-50/80 pl-8.5 pr-8 text-xs font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:border-teal-500 focus:outline-hidden transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 flex h-4 w-4 items-center justify-center rounded-full bg-slate-200 text-slate-600"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable category list */}
        <div className="scrollbar-none flex-1 overflow-y-auto px-4 pb-6 space-y-2.5">
          {/* Featured Marketplace Catalog Banner */}
          <Link
            href={meta.allHref}
            onClick={onClose}
            className="group relative flex items-center gap-3 rounded-2xl border p-3.5 shadow-2xs active:scale-[0.98] transition-all duration-200 hover:shadow-xs"
            style={{ backgroundColor: `${meta.accent}0f`, borderColor: `${meta.accent}33` }}
          >
            <div
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-white shadow-xs group-hover:scale-105 transition-transform"
              style={{ backgroundColor: meta.accent }}
            >
              <PackageCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-black text-[#0c244b] group-hover:underline">
                  Browse All {meta.label} Products
                </p>
                <Sparkles className="h-3 w-3 text-amber-500" />
              </div>
              <p className="text-[10px] font-medium text-slate-600 truncate mt-0.5">
                {meta.description}
              </p>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              {totalMarketplaceCount !== null && totalMarketplaceCount > 0 && (
                <span className="rounded-md bg-white/90 px-2 py-0.5 text-[9.5px] font-extrabold text-slate-700 shadow-2xs border border-slate-200/60">
                  {totalMarketplaceCount} items
                </span>
              )}
              <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </Link>

          {/* Section Header */}
          <div className="flex items-center justify-between px-0.5 pt-1">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              {meta.label} Categories ({categories.length})
            </p>
            <span className="text-[9.5px] font-bold text-slate-400">Tap to explore</span>
          </div>

          {/* Category Cards List */}
          {categories.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 py-8 text-center">
              <p className="text-xs font-bold text-slate-600">No matching categories found</p>
              <p className="text-[11px] text-slate-400 mt-1">Try another search term or switch tabs</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {categories.map((cat) => {
                const count = getCountFor(cat.id, cat.label);
                return (
                  <Link
                    key={cat.id}
                    href={getCategoryHref(activeMarketplace, cat.id)}
                    onClick={onClose}
                    className="group flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-2.5 sm:p-3 shadow-2xs active:scale-[0.98] hover:border-slate-300 hover:bg-white hover:shadow-xs transition-all duration-150"
                  >
                    <div
                      className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200/80 shadow-2xs group-hover:scale-105 transition-transform"
                      style={{ color: meta.accent }}
                    >
                      <cat.icon className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-slate-800 leading-tight group-hover:text-teal-700 transition-colors">
                        {cat.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {count !== null && count > 0 && (
                        <span className="rounded-md bg-white px-2 py-0.5 text-[9px] font-extrabold text-slate-600 border border-slate-200/80 shadow-2xs">
                          {count} {count === 1 ? "item" : "items"}
                        </span>
                      )}
                      <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-slate-600 group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Safe area for iOS devices */}
        <div className="h-[env(safe-area-inset-bottom)] flex-shrink-0" />
      </div>
    </>
  );
}
