"use client";

import React, { useState, useRef, useEffect, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Heart,
  Star,
  Check,
  Plus,
  Package,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  FileText,
  Sparkles,
  Coffee,
  Monitor,
  Shirt,
  LayoutGrid,
  Sprout,
  Store,
} from "lucide-react";
import { isAppwriteImage } from "@/lib/image-delivery";
import { HomeSectionHeader } from "./home-section-header";
import { sellIntentHref } from "@/lib/sell-intent";

// Section visibility toggles (hidden for now as requested)
const SHOW_CATEGORIES = false;
const SHOW_REORDER_BANNER = false;
const SHOW_SUPPLIER_BANNER = true;

interface RawB2BProduct {
  id: number | string;
  productName?: string | null;
  quality?: string | null;
  price?: string | null;
  quantity?: string | null;
  image?: string | null;
  contact?: string | null;
  email?: string | null;
  postedBy?: string | null;
  sellerCompany?: string | null;
  status?: string | null;
  isFeatured?: boolean | null;
  isLatest?: boolean | null;
  packageTier?: string | null;
  categoryTag?: string | null;
  marketplaceLabel?: string | null;
  href?: string | null;
  /** Server row tag: the newest products, or the hourly "discover" set (lib/homepage-latest-rotation.ts). */
  latestGroup?: "newest" | "discover";
}

const CATEGORIES = [
  { id: "all", label: "All", icon: LayoutGrid, bg: "bg-[#eef7f2]", text: "text-[#124b30]" },
  { id: "beauty", label: "Beauty", icon: Sparkles, bg: "bg-[#fceeee]", text: "text-[#d95c72]" },
  { id: "food", label: "Food", icon: Coffee, bg: "bg-[#fef4e2]", text: "text-[#d9822b]" },
  { id: "electronics", label: "Electronics", icon: Monitor, bg: "bg-[#edf4fe]", text: "text-[#3b82f6]" },
  { id: "fashion", label: "Fashion", icon: Shirt, bg: "bg-[#f3edfc]", text: "text-[#8b5cf6]" },
  { id: "agriculture", label: "Agriculture", icon: Sprout, bg: "bg-[#ebf8ee]", text: "text-[#16a34a]" },
];

function getSupplierName(prod: RawB2BProduct): string {
  let name = prod.postedBy || prod.sellerCompany;
  if (!name && prod.email) {
    const email = prod.email.toLowerCase();
    if (email.includes("sajoet")) name = "Sajoet Trading";
    else if (email.includes("eferata")) name = "Eferata Import PLC";
    else if (email.includes("kaliabu")) name = "Kali Coffee Co.";
    else if (email.includes("muhaba")) name = "Muhaba Coffee";
    else if (email.includes("abinetyemariam")) name = "Abinet Spice";
    else {
      const part = email.split("@")[0];
      name = part ? `${part.charAt(0).toUpperCase() + part.slice(1)} Supply` : "Verified Supplier";
    }
  }
  return name || "Verified Supplier";
}

function deduplicateProducts(items: RawB2BProduct[]): RawB2BProduct[] {
  const seenNames = new Set<string>();
  const uniqueList: RawB2BProduct[] = [];

  for (const item of items) {
    const normName = item.productName?.trim().toLowerCase();
    if (normName && !seenNames.has(normName)) {
      seenNames.add(normName);
      uniqueList.push(item);
    }
  }

  return uniqueList;
}

function formatCardPrice(rawPrice?: string | null): { formattedPrice: string; unitText: string } {
  if (!rawPrice || rawPrice.trim() === "" || rawPrice.trim() === "0") {
    return { formattedPrice: "Inquire", unitText: "" };
  }
  const trimmed = rawPrice.trim();
  const lower = trimmed.toLowerCase();
  if (lower.includes("negotiable")) {
    return { formattedPrice: "Negotiable", unitText: "" };
  }
  if (lower.includes("inquire") || lower.includes("request")) {
    return { formattedPrice: "On Request", unitText: "" };
  }

  const hasDollar = trimmed.includes("$");
  const hasETB = trimmed.toUpperCase().includes("ETB");
  const numericMatch = trimmed.match(/[\d,.]+/);

  if (numericMatch) {
    const num = numericMatch[0];
    if (hasETB) {
      return { formattedPrice: `ETB ${num}`, unitText: "/ unit" };
    }
    if (hasDollar) {
      return { formattedPrice: `$${num}`, unitText: "/ unit" };
    }
    const numVal = parseFloat(num.replace(/,/g, ""));
    if (!isNaN(numVal) && numVal < 100) {
      return { formattedPrice: `$${numVal.toFixed(2)}`, unitText: "/ unit" };
    }
    return { formattedPrice: `$${num}`, unitText: "/ unit" };
  }

  return { formattedPrice: trimmed, unitText: "/ unit" };
}

function formatMoq(quantity?: string | null): string {
  if (!quantity || quantity.trim() === "") return "Min. 1 unit";
  const trimmed = quantity.trim();
  const lower = trimmed.toLowerCase();
  if (lower.startsWith("min")) {
    return trimmed;
  }
  if (lower.startsWith("moq:")) {
    return `Min. ${trimmed.substring(4).trim()}`;
  }
  if (lower === "as requested" || lower === "on request") {
    return "Min. 1 unit";
  }
  if (lower === "wholesale" || lower === "available") {
    return "Min. 10 units";
  }
  if (/^\d+$/.test(trimmed)) {
    return `Min. ${trimmed} units`;
  }
  return `Min. ${trimmed}`;
}

function getProductRating(id: string, name: string): string {
  let hash = 0;
  const str = id + name;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  const ratings = ["4.9", "4.8", "4.9", "4.7", "5.0"];
  const index = Math.abs(hash) % ratings.length;
  return ratings[index];
}

interface LatestProductItem {
  id: string;
  name: string;
  supplier: string;
  price: string;
  priceUnit: string;
  moq: string;
  rating: string;
  image: string;
  href: string;
  categoryTag?: string;
  /** Beyond the first 12 server products: shown only in the wide desktop rail. */
  desktopOnly: boolean;
  latestGroup?: "newest" | "discover";
}

// Desktop-only (lg+) full-width layout: the products are split into two rows
// (the live 13-product catalog becomes 7 + 6). Each row is its own sideways
// rail, so there are no empty grid cells; the rows drift slowly in opposite directions (see
// DesktopProductRows). Cards keep one fixed size there.
const DESKTOP_CARD =
  "w-[200px] xl:w-[212px] 2xl:w-[224px] lg:rounded-[24px] lg:border-[#e4e9e6] lg:shadow-[0_8px_24px_-16px_rgba(17,45,31,0.32)] lg:hover:-translate-y-1 lg:hover:border-[#144f33]/25 lg:hover:shadow-[0_18px_36px_-18px_rgba(17,45,31,0.36)]";
/** Gap between desktop cards, in px; matches `gap-4` / `pr-4` below. */
const DESKTOP_GAP = 16;
/**
 * Drift per row in px per second: positive moves the cards to the left,
 * negative to the right. The rows travel in opposite directions.
 */
const DRIFT_SPEEDS = [20, -18];

const DESKTOP_QUERY = "(min-width: 1024px)";
const subscribeDesktop = (onChange: () => void) => {
  const media = window.matchMedia(DESKTOP_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};

// Mobile and tablet keep showing the first 12 latest products, as before; the
// extra products the server sends for the two-row desktop rail stay hidden there.
const MOBILE_PRODUCT_LIMIT = 12;
/** 24 newest + 24 hourly "discover" products (two desktop rows). */
const DESKTOP_PRODUCT_LIMIT = 48;

export function LatestProductsSection({
  initialProducts = [],
  wideDesktop = false,
}: {
  initialProducts?: RawB2BProduct[];
  initialPromotion?: unknown;
  /**
   * Desktop (lg+) only: the section spans the full page width, so more,
   * slightly smaller cards fit per row and the supplier banner is hidden
   * (the page shows a verified-suppliers strip instead). No effect below lg.
   */
  wideDesktop?: boolean;
}) {
  const [activeCategory, setActiveCategory] = useState("all");
  const desktopControllersRef = useRef<Array<RowController | null>>([]);
  // True on lg+ screens; the server and first client render assume mobile.
  const isDesktop = useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => false,
  );
  const usingDesktopRows = wideDesktop && isDesktop;
  const [wishlisted, setWishlisted] = useState<Record<string, boolean>>({});
  const sliderRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    if (!sliderRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = sliderRef.current;
    setCanScrollLeft(scrollLeft > 10);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
  };

  useEffect(() => {
    checkScroll();
  }, []);

  const scroll = (direction: "left" | "right") => {
    if (usingDesktopRows) {
      for (const row of desktopControllersRef.current) row?.nudge(direction);
      return;
    }
    if (!sliderRef.current) return;
    const offset = sliderRef.current.clientWidth * 0.75;
    sliderRef.current.scrollBy({
      left: direction === "left" ? -offset : offset,
      behavior: "smooth",
    });
  };

  const toggleWishlist = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setWishlisted((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const allProducts: LatestProductItem[] = (() => {
    const approvedOnly = initialProducts.filter(
      (product) => !product.status || product.status.toLowerCase() === "approved",
    );
    const latestMarked = approvedOnly.filter((product) => Boolean(product.isLatest));
    const otherApproved = approvedOnly.filter((product) => !product.isLatest);
    const nonFeatured = otherApproved.filter((product) => !product.isFeatured);
    const featured = otherApproved.filter((product) => Boolean(product.isFeatured));

    // Position in the server list: the first MOBILE_PRODUCT_LIMIT are exactly the
    // products this section showed before the server started sending more.
    const rawIndex = new Map(initialProducts.map((product, index) => [product, index]));
    const isExtra = (raw: RawB2BProduct) => (rawIndex.get(raw) ?? 0) >= MOBILE_PRODUCT_LIMIT;

    return deduplicateProducts([...latestMarked, ...nonFeatured, ...featured])
      .filter((raw) => wideDesktop || !isExtra(raw))
      .slice(0, wideDesktop ? DESKTOP_PRODUCT_LIMIT : 14)
      .map((raw) => {
        const cleanName = raw.productName?.trim() || "Export Commodity";
        const { formattedPrice, unitText } = formatCardPrice(raw.price);
        const moqText = formatMoq(raw.quantity);
        const rating = getProductRating(String(raw.id), cleanName);

        return {
          id: String(raw.id),
          name: cleanName,
          supplier: getSupplierName(raw),
          price: formattedPrice,
          priceUnit: unitText,
          moq: moqText,
          rating,
          image: raw.image || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
          href: raw.href || `/marketplace/b2b/product/${raw.id}`,
          categoryTag: raw.categoryTag || raw.quality || "",
          desktopOnly: isExtra(raw),
          latestGroup: raw.latestGroup,
        };
      });
  })();

  const displayedProducts = (() => {
    if (activeCategory === "all") return allProducts;
    const cat = activeCategory.toLowerCase();
    const filtered = allProducts.filter((p) => {
      const name = p.name.toLowerCase();
      const tag = (p.categoryTag || "").toLowerCase();
      if (cat === "food") return name.includes("coffee") || name.includes("cabbage") || name.includes("grain") || name.includes("tea") || name.includes("spice") || tag.includes("food");
      if (cat === "beauty") return name.includes("care") || name.includes("soap") || name.includes("cosmetic") || name.includes("oil") || tag.includes("beauty");
      if (cat === "electronics") return name.includes("meter") || name.includes("phone") || name.includes("machine") || name.includes("electronic") || tag.includes("electronic");
      if (cat === "fashion") return name.includes("cotton") || name.includes("shirt") || name.includes("leather") || name.includes("textile") || tag.includes("fashion");
      if (cat === "agriculture") return name.includes("bean") || name.includes("seed") || name.includes("coffee") || name.includes("crop") || tag.includes("agri");
      return true;
    });
    return filtered.length > 0 ? filtered : allProducts;
  })();

  return (
    <section
      className={`w-full min-w-0 space-y-6 sm:space-y-5 ${
        wideDesktop
          ? "lg:relative lg:left-1/2 lg:w-[calc(100vw-5rem)] lg:-translate-x-1/2"
          : ""
      }`}
    >
      {/* ── 1. "Browse categories" Horizontal Scrollable Section ── */}
      {SHOW_CATEGORIES && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-[17px] sm:text-[19px] font-bold text-[#142018] tracking-tight">
              Browse categories
            </h3>
            <Link
              href="/marketplace/categories"
              className="text-[12.5px] sm:text-[13.5px] font-semibold text-[#144f33] hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="flex items-center gap-3 overflow-x-auto scrollbar-none py-1 -mx-1 px-1">
            {CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat.id;
              const Icon = cat.icon;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className="flex flex-col items-center gap-1.5 shrink-0 group focus:outline-hidden"
                >
                  <div
                    className={`w-[52px] h-[52px] sm:w-[58px] sm:h-[58px] rounded-[18px] sm:rounded-[20px] flex items-center justify-center transition-all ${
                      isActive
                        ? "border-2 border-[#124b30] bg-[#eef7f2] shadow-xs scale-105"
                        : `${cat.bg} border border-black/5 hover:scale-105`
                    }`}
                  >
                    <Icon className={`w-5 h-5 sm:w-6 sm:h-6 ${isActive ? "text-[#124b30]" : cat.text}`} />
                  </div>
                  <span
                    className={`text-[11px] sm:text-[12px] font-medium leading-none ${
                      isActive ? "text-[#124b30] font-bold" : "text-[#6b7570]"
                    }`}
                  >
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── 2. "Running low?" Callout Card ── */}
      {SHOW_REORDER_BANNER && (
        <Link
          href="/marketplace/b2b/products"
          className="block rounded-[20px] bg-[#f2f8f4] border border-[#e1eee4] p-3 sm:p-3.5 hover:border-[#124b30]/30 transition-all shadow-2xs group"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-[14px] bg-[#124b30] text-emerald-300 flex items-center justify-center shrink-0 shadow-xs">
                <FileText className="w-5 h-5 text-emerald-300" />
              </div>
              <div className="min-w-0">
                <h4 className="text-[13.5px] sm:text-[14.5px] font-bold text-[#142018] leading-tight">
                  Running low?
                </h4>
                <p className="text-[11px] sm:text-[12px] text-[#6b7570] font-normal leading-tight mt-0.5 truncate">
                  Reorder your 6 frequent items in one tap
                </p>
              </div>
            </div>

            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white shadow-xs flex items-center justify-center text-[#142018] group-hover:translate-x-0.5 group-hover:bg-[#124b30] group-hover:text-white transition-all shrink-0">
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>
        </Link>
      )}

      {/* ── 3. "CURATED FOR YOUR STORE" - "Recommended for you" ── */}
      <div className="space-y-3">
        <HomeSectionHeader
          eyebrow="Curated for your store"
          title={
            <>
              Recommended for you
              <span className="sr-only"> - Latest Products</span>
            </>
          }
          titleAriaLabel="Latest Products"
          action={{ href: "/marketplace/local/products", label: "See all" }}
          controls={
            <div className="mr-1 hidden items-center gap-1 sm:flex">
              <button
                type="button"
                onClick={() => scroll("left")}
                disabled={!usingDesktopRows && !canScrollLeft}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#e3e8e5] bg-white text-[#55605a] transition-all hover:bg-[#f4f7f5] disabled:cursor-not-allowed disabled:opacity-30"
                aria-label="Scroll left"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scroll("right")}
                disabled={!usingDesktopRows && !canScrollRight}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#e3e8e5] bg-white text-[#55605a] transition-all hover:bg-[#f4f7f5] disabled:cursor-not-allowed disabled:opacity-30"
                aria-label="Scroll right"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          }
        />

        {/* Horizontal Sliding Rail — phones and tablets (and desktop when not wide).
            Bleeds to the screen edge on mobile/tablet, aligned to the gutter. */}
        <div
          ref={sliderRef}
          onScroll={checkScroll}
          data-testid="homepage-product-rail"
          className={`-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto scroll-smooth px-4 pb-2 pt-1 scrollbar-none sm:-mx-6 sm:py-1 sm:pb-1.5 sm:scroll-px-6 sm:gap-3 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0 ${
            wideDesktop ? "lg:hidden" : ""
          }`}
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {displayedProducts.length > 0
            ? displayedProducts
                .filter((product) => !product.desktopOnly)
                .map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isFav={Boolean(wishlisted[product.id])}
                    onToggleWishlist={toggleWishlist}
                    className="w-[164px] sm:w-[190px] md:w-[205px] snap-start"
                  />
                ))
            : Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)}
        </div>

        {/* Desktop (lg+): two rows drifting gently in opposite directions; both can be scrolled by hand. */}
        {wideDesktop && displayedProducts.length > 0 && (
          <DesktopProductRows
            products={displayedProducts}
            wishlisted={wishlisted}
            onToggleWishlist={toggleWishlist}
            controllersRef={desktopControllersRef}
          />
        )}
      </div>

      {/* ── 4. "SELL ON TRADEETHIOPIA" Supplier Growth Banner ── */}
      {SHOW_SUPPLIER_BANNER && (
        <div
          data-testid="managed-homepage-ad"
          data-promotion-id="tradeethiopia-supplier"
          className={`relative flex min-h-[118px] items-center overflow-hidden rounded-[24px] bg-[#141d17] px-5 py-[18px] text-white shadow-[0_14px_30px_-14px_rgba(20,29,23,0.6)] sm:min-h-[132px] sm:rounded-[26px] sm:px-6 sm:py-6 sm:shadow-sm ${
            wideDesktop ? "lg:hidden" : ""
          }`}
        >
          <div className="relative z-10 min-w-0 max-w-[74%] sm:max-w-[60%]">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#b8f249]">
              <Store className="w-3.5 h-3.5" /> SELL ON TRADEETHIOPIA
            </span>
            <h3 className="mt-2 sm:mt-1.5 text-[17px] sm:text-[18px] font-semibold sm:font-bold text-white tracking-tight leading-[1.3] sm:leading-snug">
              Reach thousands of independent retailers.
            </h3>
            <Link
              href={sellIntentHref("/")}
              className="mt-3.5 sm:mt-2.5 inline-flex items-center gap-2 sm:gap-1.5 text-[12px] font-bold sm:font-semibold text-white sm:text-white/90 hover:text-white group"
            >
              <span>Become a supplier</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform text-[#b8f249]" />
            </Link>
          </div>

          {/* Lime disc that bleeds off the top-right corner of the banner */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-6 -top-4 flex h-[104px] w-[104px] items-center justify-center rounded-full bg-[#b8f249] sm:-right-5 sm:-top-6 sm:h-[156px] sm:w-[156px]"
          >
            <Package className="mr-4 mt-2 h-8 w-8 stroke-[1.6] text-[#141d17] sm:mr-4 sm:mt-6 sm:h-11 sm:w-11" />
          </div>
        </div>
      )}
    </section>
  );
}

/* ── Product card (shared by the mobile rail and the desktop rows) ── */

function ProductCard({
  product,
  isFav,
  onToggleWishlist,
  className = "",
}: {
  product: LatestProductItem;
  isFav: boolean;
  onToggleWishlist: (id: string, e: React.MouseEvent) => void;
  className?: string;
}) {
  return (
    <Link
      href={product.href}
      data-card=""
      className={`group shrink-0 rounded-[20px] sm:rounded-[22px] bg-white overflow-hidden border border-[#edf0ee] shadow-[0_6px_18px_-10px_rgba(17,24,28,0.14)] sm:shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:shadow-md hover:border-[#144f33]/30 transition-all duration-200 flex flex-col justify-between ${className}`}
    >
      <div>
        {/* Near-square image container (11:10) */}
        <div className="relative aspect-[11/10] w-full overflow-hidden bg-[#f3f4f3] flex items-center justify-center lg:aspect-[6/5]">
          {/* Floating Wishlist Heart Button */}
          <button
            type="button"
            onClick={(e) => onToggleWishlist(product.id, e)}
            className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 z-10 w-7 h-7 sm:w-[32px] sm:h-[32px] rounded-full bg-white/90 backdrop-blur-md shadow-[0_2px_6px_rgba(0,0,0,0.08)] flex items-center justify-center transition-transform active:scale-90 hover:bg-white"
            aria-label="Save to wishlist"
          >
            <Heart
              className={`w-3.5 h-3.5 sm:w-[17px] sm:h-[17px] stroke-[1.75] transition-colors ${
                isFav ? "fill-rose-500 text-rose-500" : "text-[#55605a] hover:text-rose-500"
              }`}
            />
          </button>

          {/* Floating Dark Rating Badge */}
          <span className="absolute bottom-2 left-2 sm:bottom-2.5 sm:left-2.5 z-10 inline-flex items-center gap-1 rounded-[6px] bg-[#121815]/80 backdrop-blur-md px-1.5 py-0.5 sm:px-2 sm:py-0.5 text-[10px] sm:text-[10.5px] font-bold text-white shadow-xs">
            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
            <span className="tracking-tight">{product.rating}</span>
          </span>

          {/* Product Image */}
          {product.image ? (
            <Image
              src={product.image}
              alt={product.name}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              sizes="(max-width: 640px) 160px, 224px"
              unoptimized={isAppwriteImage(product.image)}
            />
          ) : (
            <Package className="w-8 h-8 text-slate-300" />
          )}
        </div>

        {/* Content below image */}
        <div className="px-3 pt-2.5 pb-0.5 lg:px-4 lg:pt-3.5">
          <div className="flex items-center gap-1 text-[10.5px] sm:text-[11px] font-normal text-[#6b7570] leading-none truncate">
            <span className="truncate">{product.supplier}</span>
            <span
              className="inline-flex items-center justify-center w-[13px] h-[13px] rounded-full bg-[#1b7a4e] text-white shrink-0 ml-0.5"
              title="Verified Supplier"
            >
              <Check className="w-2 h-2 stroke-[3.5]" />
            </span>
          </div>

          <h3 className="mt-1 text-[13px] font-semibold text-[#141d18] line-clamp-1 leading-snug group-hover:text-[#144f33] transition-colors lg:mt-1.5 lg:text-[14px]">
            {product.name}
          </h3>
        </div>
      </div>

      {/* Bottom Row: Price, MOQ & Action Button */}
      <div className="px-3 pb-3 pt-2 flex items-end justify-between lg:px-4 lg:pb-4 lg:pt-3">
        <div className="flex flex-col min-w-0 pr-1">
          <div className="flex items-baseline gap-1 truncate">
            <span className="text-[15px] font-bold text-[#11181c] tracking-tight leading-none lg:text-[16px]">
              {product.price}
            </span>
            {product.priceUnit && (
              <span className="text-[10px] font-normal text-[#8e9893] leading-none">{product.priceUnit}</span>
            )}
          </div>
          <span className="text-[10.5px] sm:text-[10px] font-normal text-[#8e9893] mt-1 sm:mt-0.5 leading-none truncate block">
            {product.moq}
          </span>
        </div>

        <div
          className="w-[32px] h-[32px] rounded-[10px] bg-[#124b30] group-hover:bg-[#18603e] active:scale-90 text-white flex items-center justify-center shadow-xs transition-all shrink-0 lg:h-9 lg:w-9 lg:rounded-xl"
          aria-hidden="true"
        >
          <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white stroke-[2.75]" />
        </div>
      </div>
    </Link>
  );
}

function ProductCardSkeleton() {
  return (
    <div className="w-[164px] sm:w-[190px] shrink-0 rounded-[20px] sm:rounded-[22px] bg-white overflow-hidden border border-[#edf0ee] shadow-2xs flex flex-col justify-between animate-pulse min-h-[200px]">
      <div>
        <div className="aspect-[11/10] bg-slate-100" />
        <div className="p-2.5 space-y-1.5">
          <div className="w-16 h-2 rounded bg-slate-200" />
          <div className="w-full h-3 rounded bg-slate-200" />
        </div>
      </div>
      <div className="p-2.5 pt-0 flex justify-between items-end">
        <div className="w-16 h-3 rounded bg-slate-200" />
        <div className="w-7 h-7 rounded-[9px] bg-slate-200" />
      </div>
    </div>
  );
}

/* ── Desktop rows: smooth glide carousel (row 1 drifts left, row 2 right) ── */

/** Soft fade at both row edges so cards glide in and out. */
const ROW_FADE = "linear-gradient(to right, transparent, #000 40px, #000 calc(100% - 40px), transparent)";
/** A row needs this many cards before it loops; fewer simply sit at the start. */
const MIN_LOOP_CARDS = 4;
/** Pointer travel (px) before a press becomes a drag instead of a click. */
const DRAG_THRESHOLD = 6;
/** Momentum decay: the share of speed kept after one second of coasting. */
const MOMENTUM_KEEP_PER_SECOND = 0.004;
/** Pause after the visitor's last input before the drift eases back in. */
const RESUME_AFTER_MS = 2500;
/** Time for the drift to ease from still to full speed. */
const DRIFT_EASE_IN_S = 0.9;
/** Header arrows: glide by three cards over this long. */
const NUDGE_CARDS = 3;
const NUDGE_MS = 560;

/** Imperative handle each row gives the section (used by the header arrows). */
type RowController = { nudge: (direction: "left" | "right") => void };

function DesktopProductRows({
  products,
  wishlisted,
  onToggleWishlist,
  controllersRef,
}: {
  products: LatestProductItem[];
  wishlisted: Record<string, boolean>;
  onToggleWishlist: (id: string, e: React.MouseEvent) => void;
  controllersRef: React.MutableRefObject<Array<RowController | null>>;
}) {
  // Row 1: the newest products. Row 2: the hourly "discover" set from deeper
  // in the latest pool. Without server tags (or no discover set), split evenly;
  // six or fewer products make one row.
  const discover = products.filter((p) => p.latestGroup === "discover");
  const half = products.length > 6 ? Math.ceil(products.length / 2) : products.length;
  const [first, second] =
    discover.length > 0
      ? [products.filter((p) => p.latestGroup !== "discover"), discover]
      : [products.slice(0, half), products.slice(half)];
  const rows = [first, second].filter((row) => row.length > 0);

  return (
    <div className="hidden space-y-1 lg:block" data-testid="homepage-product-rows">
      {rows.map((row, index) => (
        <DriftRow
          key={index}
          index={index}
          label={index === 0 ? "Newest products" : "More latest products, refreshed every hour"}
          products={row}
          speed={DRIFT_SPEEDS[index] ?? DRIFT_SPEEDS[DRIFT_SPEEDS.length - 1]}
          wishlisted={wishlisted}
          onToggleWishlist={onToggleWishlist}
          controllersRef={controllersRef}
        />
      ))}
    </div>
  );
}

function DriftRow({
  index,
  label,
  products,
  speed,
  wishlisted,
  onToggleWishlist,
  controllersRef,
}: {
  index: number;
  label: string;
  products: LatestProductItem[];
  speed: number;
  wishlisted: Record<string, boolean>;
  onToggleWishlist: (id: string, e: React.MouseEvent) => void;
  controllersRef: React.MutableRefObject<Array<RowController | null>>;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  /** Width of one copy of the cards (one loop period), measured. */
  const loopWidthRef = useRef(0);
  // Copies rendered: enough to always fill the row (no empty space at the
  // end) plus one, so the movement can loop seamlessly either way.
  const [copies, setCopies] = useState(1);
  const loops = copies > 1;

  useEffect(() => {
    const viewport = viewportRef.current;
    const copy = copyRef.current;
    if (!viewport || !copy) return;
    const measure = () => {
      const width = copy.offsetWidth;
      loopWidthRef.current = width;
      setCopies(
        products.length < MIN_LOOP_CARDS || width === 0
          ? 1
          : Math.max(2, Math.ceil(viewport.clientWidth / width) + 1),
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(copy);
    return () => observer.disconnect();
  }, [products.length]);

  useGlideCarousel({ viewportRef, trackRef, loopWidthRef, loops, speed, index, controllersRef });

  const cards = (keyPrefix: string) =>
    products.map((product) => (
      <ProductCard
        key={`${keyPrefix}${product.id}`}
        product={product}
        isFav={Boolean(wishlisted[product.id])}
        onToggleWishlist={onToggleWishlist}
        className={DESKTOP_CARD}
      />
    ));

  return (
    <div
      ref={viewportRef}
      role="region"
      aria-label={label}
      // Horizontal gestures are handled here; vertical ones still scroll the page.
      className="cursor-grab select-none overflow-hidden py-2 [touch-action:pan-y] data-[dragging=true]:cursor-grabbing data-[dragging=true]:[&_a]:pointer-events-none"
      style={loops ? { maskImage: ROW_FADE, WebkitMaskImage: ROW_FADE } : undefined}
    >
      <div ref={trackRef} className="flex w-max will-change-transform">
        <div ref={copyRef} className="flex shrink-0 gap-4 pr-4">
          {cards("")}
        </div>
        {/* Repeats exist only for the seamless loop: hidden from assistive tech and the tab order. */}
        {Array.from({ length: copies - 1 }, (_, i) => (
          <div key={i} className="flex shrink-0 gap-4 pr-4" aria-hidden="true" inert>
            {cards(`copy${i}-`)}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Moves a row's track with a GPU transform (sub-pixel, so motion glides
 * rather than stepping a pixel at a time) and handles every way of moving it:
 *
 * - Drift: `speed` px/s (positive → cards move left, negative → right). It
 *   eases in, pauses while the row is hovered by a mouse or has keyboard
 *   focus, waits RESUME_AFTER_MS after any input, stops off screen or in a
 *   hidden tab, and never runs with `prefers-reduced-motion: reduce`.
 * - Drag / swipe in either direction with momentum on release. A press only
 *   becomes a drag after DRAG_THRESHOLD px, so clicks still open products,
 *   and a click that ends a drag is swallowed.
 * - Trackpad horizontal swipes and Shift+wheel, 1:1. Vertical wheel scrolling
 *   is left to the page.
 * - Header arrows (via `controllersRef`) and keyboard focus glide with an ease-out.
 *
 * Looping rows wrap by one copy's width, so every direction is endless;
 * shorter rows are clamped to their ends.
 */
function useGlideCarousel({
  viewportRef,
  trackRef,
  loopWidthRef,
  loops,
  speed,
  index,
  controllersRef,
}: {
  viewportRef: React.RefObject<HTMLDivElement | null>;
  trackRef: React.RefObject<HTMLDivElement | null>;
  loopWidthRef: React.MutableRefObject<number>;
  loops: boolean;
  speed: number;
  index: number;
  controllersRef: React.MutableRefObject<Array<RowController | null>>;
}) {
  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let offset = 0; // px, track translateX
    let velocity = 0; // px/s, momentum after a drag
    let drift = 0; // 0..1, eased drift strength
    let hovering = false;
    let focused = false;
    let dragging = false;
    let visible = true;
    let idleUntil = 0;
    let tween: { from: number; to: number; start: number } | null = null;
    let frame = 0;
    let last = performance.now();

    const now = () => performance.now();
    const hold = (ms = RESUME_AFTER_MS) => {
      idleUntil = now() + ms;
      drift = 0;
    };

    /** Keeps a looping offset within one period (seamless), or clamps a short row. */
    const normalize = (x: number) => {
      const period = loopWidthRef.current;
      if (loops && period > 0) {
        const n = x % period;
        return n > 0 ? n - period : n;
      }
      const min = Math.min(0, viewport.clientWidth - track.scrollWidth);
      return Math.min(0, Math.max(min, x));
    };

    const render = () => {
      const next = normalize(offset);
      if (tween && next !== offset) {
        // A wrap moved the frame of reference: move the glide with it.
        tween.from += next - offset;
        tween.to += next - offset;
      }
      offset = next;
      track.style.transform = `translate3d(${offset.toFixed(2)}px, 0, 0)`;
    };

    const tick = (time: number) => {
      const dt = Math.min(0.05, (time - last) / 1000);
      last = time;
      if (tween) {
        const p = Math.min(1, (time - tween.start) / NUDGE_MS);
        offset = tween.from + (tween.to - tween.from) * (1 - Math.pow(1 - p, 3));
        if (p >= 1) tween = null;
      } else if (!dragging) {
        if (Math.abs(velocity) > 4) {
          offset += velocity * dt;
          velocity *= Math.pow(MOMENTUM_KEEP_PER_SECOND, dt);
        } else {
          velocity = 0;
          const canDrift = loops && !reduceMotion && !hovering && !focused && time >= idleUntil && !document.hidden;
          drift = canDrift ? Math.min(1, drift + dt / DRIFT_EASE_IN_S) : 0;
          // Ease-in curve so the drift starts imperceptibly.
          offset -= speed * drift * drift * dt;
        }
      }
      render();
      frame = visible ? requestAnimationFrame(tick) : 0;
    };
    const start = () => {
      if (frame) return;
      last = now();
      frame = requestAnimationFrame(tick);
    };

    const glideBy = (delta: number) => {
      velocity = 0;
      tween = { from: offset, to: offset + delta, start: now() };
      hold();
      start();
    };

    // ── Header arrows ──
    const controllers = controllersRef.current;
    controllers[index] = {
      nudge: (direction) => {
        const card = track.querySelector<HTMLElement>("[data-card]");
        const step = card ? (card.offsetWidth + DESKTOP_GAP) * NUDGE_CARDS : viewport.clientWidth * 0.6;
        // "left" shows earlier cards (track moves right), "right" shows later ones.
        glideBy(direction === "left" ? step : -step);
      },
    };

    // ── Hover and keyboard focus ──
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === "mouse") hovering = true;
    };
    const onLeave = () => {
      hovering = false;
    };
    const onFocusIn = (e: FocusEvent) => {
      focused = true;
      viewport.scrollLeft = 0; // the browser may scroll a hidden-overflow box on focus
      const target = (e.target as HTMLElement).closest<HTMLElement>("[data-card]");
      if (!target) return;
      const box = viewport.getBoundingClientRect();
      const rect = target.getBoundingClientRect();
      const pad = 48;
      if (rect.left < box.left + pad) glideBy(box.left + pad - rect.left);
      else if (rect.right > box.right - pad) glideBy(box.right - pad - rect.right);
    };
    const onFocusOut = () => {
      focused = false;
      hold();
    };

    // ── Drag / swipe ──
    let pointerId: number | null = null;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let suppressClick = false;
    let samples: Array<{ x: number; t: number }> = [];

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      pointerId = e.pointerId;
      startX = lastX = e.clientX;
      startY = e.clientY;
      samples = [{ x: e.clientX, t: e.timeStamp }];
      tween = null;
      velocity = 0; // a press catches a coasting row
      hold();
      start();
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      if (!dragging) {
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (Math.abs(dy) > DRAG_THRESHOLD * 1.5 && Math.abs(dy) > Math.abs(dx)) {
          pointerId = null; // a vertical gesture: leave it to the page
          return;
        }
        if (Math.abs(dx) < DRAG_THRESHOLD) return;
        dragging = true;
        viewport.dataset.dragging = "true";
        viewport.setPointerCapture(e.pointerId);
      }
      offset += e.clientX - lastX;
      lastX = e.clientX;
      samples.push({ x: e.clientX, t: e.timeStamp });
      while (samples.length > 2 && e.timeStamp - samples[0].t > 100) samples.shift();
    };
    const endDrag = (e: PointerEvent, cancelled: boolean) => {
      if (e.pointerId !== pointerId) return;
      pointerId = null;
      if (!dragging) return;
      dragging = false;
      delete viewport.dataset.dragging;
      suppressClick = true;
      const first = samples[0];
      const latest = samples[samples.length - 1];
      const span = latest.t - first.t;
      velocity = !cancelled && span > 0 ? Math.max(-4000, Math.min(4000, ((latest.x - first.x) / span) * 1000)) : 0;
      hold();
    };
    const onPointerUp = (e: PointerEvent) => endDrag(e, false);
    const onPointerCancel = (e: PointerEvent) => endDrag(e, true);
    const onClickCapture = (e: MouseEvent) => {
      if (!suppressClick) return;
      suppressClick = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const onDragStart = (e: DragEvent) => e.preventDefault(); // no ghost images of links or photos

    // ── Trackpad / Shift+wheel ──
    const onWheel = (e: WheelEvent) => {
      const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (!horizontal) return; // vertical wheel scrolls the page
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? viewport.clientWidth : 1;
      tween = null;
      velocity = 0;
      offset -= horizontal * unit;
      hold();
      start();
    };

    // ── Off screen: stop the loop entirely ──
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    observer.observe(viewport);

    viewport.addEventListener("pointerenter", onEnter);
    viewport.addEventListener("pointerleave", onLeave);
    viewport.addEventListener("focusin", onFocusIn);
    viewport.addEventListener("focusout", onFocusOut);
    viewport.addEventListener("pointerdown", onPointerDown);
    viewport.addEventListener("pointermove", onPointerMove);
    viewport.addEventListener("pointerup", onPointerUp);
    viewport.addEventListener("pointercancel", onPointerCancel);
    viewport.addEventListener("click", onClickCapture, true);
    viewport.addEventListener("dragstart", onDragStart);
    viewport.addEventListener("wheel", onWheel, { passive: false });
    start();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controllers[index] = null;
      viewport.removeEventListener("pointerenter", onEnter);
      viewport.removeEventListener("pointerleave", onLeave);
      viewport.removeEventListener("focusin", onFocusIn);
      viewport.removeEventListener("focusout", onFocusOut);
      viewport.removeEventListener("pointerdown", onPointerDown);
      viewport.removeEventListener("pointermove", onPointerMove);
      viewport.removeEventListener("pointerup", onPointerUp);
      viewport.removeEventListener("pointercancel", onPointerCancel);
      viewport.removeEventListener("click", onClickCapture, true);
      viewport.removeEventListener("dragstart", onDragStart);
      viewport.removeEventListener("wheel", onWheel);
    };
  }, [viewportRef, trackRef, loopWidthRef, loops, speed, index, controllersRef]);
}
