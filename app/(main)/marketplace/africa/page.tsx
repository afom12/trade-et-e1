"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Sprout,
  Settings,
  Shirt,
  Building2,
  Gem,
  Sparkles,
  Grid,
  ShieldCheck,
  Lock,
  Truck,
  Headphones,
  Handshake,
  Star,
  Heart,
  ArrowRight,
  Store,
  Globe,
  FileText,
  Package,
  Warehouse,
  Home,
  LayoutGrid,
  ShoppingBag,
  MessageCircle,
  User,
  Users,
  X,
  Plus,
  Minus,
  CheckCircle2,
  Send,
  ShoppingCart,
  Filter,
  BadgeCheck,
  ChevronRight,
  Clock,
  MapPin,
  FileSpreadsheet,
  Search,
  RefreshCw,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { MarketplaceSwitcher } from "@/features/marketplaces/components/marketplace-switcher";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { AFRICA_MARKETPLACE_CATEGORIES } from "@/features/marketplaces/data/marketplace-categories";

/* ═══════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════ */

interface ProductItem {
  id: string;
  title: string;
  subtitle: string;
  country: string;
  countryCode: string;
  price: string;
  numericPrice: number;
  originalPrice?: string;
  discount?: string;
  rating: number;
  reviews: number;
  image: string;
  category: string;
  moq: string;
  supplier: {
    name: string;
    verified: boolean;
    years: number;
    responseTime: string;
  };
}

interface CartItem {
  product: ProductItem;
  quantity: number;
}

/* ═══════════════════════════════════════════════════════════════
   DATA
   ═══════════════════════════════════════════════════════════════ */

const categories = [
  { label: "Agriculture\n& Agro", key: "Agriculture", icon: Sprout, color: "#16a34a" },
  { label: "Machinery\n& Equipment", key: "Machinery", icon: Settings, color: "#2563eb" },
  { label: "Textile &\nApparel", key: "Textile", icon: Shirt, color: "#9333ea" },
  { label: "Building &\nConstruction", key: "Building", icon: Building2, color: "#ea580c" },
  { label: "Minerals &\nMetals", key: "Minerals", icon: Gem, color: "#854d0e" },
  { label: "More\nCategories", key: "All", icon: Grid, color: "#6b7280" },
];

const countries = [
  { name: "Egypt", code: "eg", flag: "🇪🇬" },
  { name: "Nigeria", code: "ng", flag: "🇳🇬" },
  { name: "South Africa", code: "za", flag: "🇿🇦" },
  { name: "Kenya", code: "ke", flag: "🇰🇪" },
  { name: "Ethiopia", code: "et", flag: "🇪🇹" },
  { name: "Ghana", code: "gh", flag: "🇬🇭" },
  { name: "All 54 Countries", code: "all", flag: "🌍" },
];

const staticTopDeals: ProductItem[] = [
  {
    id: "deal-1",
    title: "Tractor 100HP",
    subtitle: "Heavy Agricultural Machinery",
    country: "Nigeria",
    countryCode: "ng",
    price: "ETB 2,850,000",
    numericPrice: 2850000,
    originalPrice: "ETB 3,360,000",
    discount: "-15%",
    rating: 4.9,
    reviews: 42,
    image: "/images/tractor-100hp.png",
    category: "Machinery",
    moq: "1 unit",
    supplier: {
      name: "Dangote Agri Equipment Ltd",
      verified: true,
      years: 6,
      responseTime: "< 15 mins",
    },
  },
  {
    id: "deal-2",
    title: "Cocoa Beans",
    subtitle: "Premium Grade A Cocoa",
    country: "Ghana",
    countryCode: "gh",
    price: "ETB 125 / kg",
    numericPrice: 125,
    originalPrice: "ETB 139 / kg",
    discount: "-10%",
    rating: 4.8,
    reviews: 156,
    image: "/images/cocoa-beans.png",
    category: "Agriculture",
    moq: "500 kg",
    supplier: {
      name: "Ashanti Cocoa Exporters",
      verified: true,
      years: 8,
      responseTime: "< 30 mins",
    },
  },
  {
    id: "deal-3",
    title: "Rice Milling Machine",
    subtitle: "2000kg/Hour High Capacity",
    country: "Uganda",
    countryCode: "ug",
    price: "ETB 320,000",
    numericPrice: 320000,
    originalPrice: "ETB 400,000",
    discount: "-20%",
    rating: 4.7,
    reviews: 38,
    image: "/images/rice-milling-machine.png",
    category: "Machinery",
    moq: "1 unit",
    supplier: {
      name: "Nile Agri-Tech Industries",
      verified: true,
      years: 4,
      responseTime: "< 1 hour",
    },
  },
  {
    id: "deal-4",
    title: "Extra Virgin Olive Oil",
    subtitle: "500ml Cold Pressed",
    country: "Tunisia",
    countryCode: "tn",
    price: "ETB 580",
    numericPrice: 580,
    originalPrice: "ETB 660",
    discount: "-12%",
    rating: 4.9,
    reviews: 89,
    image: "/images/olive-oil.png",
    category: "Agriculture",
    moq: "50 bottles",
    supplier: {
      name: "Carthage Oils & Exports",
      verified: true,
      years: 5,
      responseTime: "< 20 mins",
    },
  },
];

const staticFeaturedProducts: ProductItem[] = [
  {
    id: "feat-1",
    title: "Handwoven Basket",
    subtitle: "Traditional African Craft",
    country: "Kenya",
    countryCode: "ke",
    price: "ETB 1,250",
    numericPrice: 1250,
    rating: 4.7,
    reviews: 86,
    image: "/images/handwoven-basket.png",
    category: "Textile",
    moq: "10 pieces",
    supplier: {
      name: "Rift Valley Artisans Co-op",
      verified: true,
      years: 3,
      responseTime: "< 1 hour",
    },
  },
  {
    id: "feat-2",
    title: "BunaTale Coffee",
    subtitle: "Yirgacheffe Single Origin",
    country: "Ethiopia",
    countryCode: "et",
    price: "ETB 850",
    numericPrice: 850,
    rating: 4.9,
    reviews: 210,
    image: "/images/bunatale-coffee.png",
    category: "Agriculture",
    moq: "20 bags",
    supplier: {
      name: "BunaTale Coffee Traders",
      verified: true,
      years: 7,
      responseTime: "< 10 mins",
    },
  },
  {
    id: "feat-3",
    title: "Shea Butter",
    subtitle: "100% Unrefined Organic",
    country: "Ghana",
    countryCode: "gh",
    price: "ETB 950",
    numericPrice: 950,
    rating: 4.6,
    reviews: 72,
    image: "/images/shea-butter.png",
    category: "Agriculture",
    moq: "10 kg",
    supplier: {
      name: "Tamale Natural Organics",
      verified: true,
      years: 5,
      responseTime: "< 45 mins",
    },
  },
  {
    id: "feat-4",
    title: "Genuine Leather Bag",
    subtitle: "Full Grain Moroccan Leather",
    country: "Morocco",
    countryCode: "ma",
    price: "ETB 2,600",
    numericPrice: 2600,
    rating: 4.9,
    reviews: 64,
    image: "/images/leather-bag.png",
    category: "Textile",
    moq: "5 pieces",
    supplier: {
      name: "Marrakech Leather Guild",
      verified: true,
      years: 9,
      responseTime: "< 15 mins",
    },
  },
  {
    id: "feat-5",
    title: "Organic Ethiopian Spices",
    subtitle: "Authentic Berbere Blend",
    country: "Ethiopia",
    countryCode: "et",
    price: "ETB 450",
    numericPrice: 450,
    rating: 4.9,
    reviews: 112,
    image: "/images/spices-bundle.png",
    category: "Agriculture",
    moq: "5 kg",
    supplier: {
      name: "Abyssinia Spice Mills",
      verified: true,
      years: 4,
      responseTime: "< 30 mins",
    },
  },
  {
    id: "feat-6",
    title: "Raw Cashew Nuts",
    subtitle: "W320 Export Grade",
    country: "Côte d'Ivoire",
    countryCode: "ci",
    price: "ETB 780 / kg",
    numericPrice: 780,
    rating: 4.8,
    reviews: 95,
    image: "/images/cashew-nuts.png",
    category: "Agriculture",
    moq: "100 kg",
    supplier: {
      name: "Abidjan Cashew Traders",
      verified: true,
      years: 6,
      responseTime: "< 2 hours",
    },
  },
  {
    id: "feat-7",
    title: "Ankara Kente Fabric",
    subtitle: "100% Premium Cotton",
    country: "Ghana",
    countryCode: "gh",
    price: "ETB 1,850",
    numericPrice: 1850,
    rating: 4.7,
    reviews: 58,
    image: "/images/african-textile.png",
    category: "Textile",
    moq: "10 yards",
    supplier: {
      name: "Accra Textile Mills",
      verified: true,
      years: 5,
      responseTime: "< 1 hour",
    },
  },
  {
    id: "feat-8",
    title: "Solar Water Pump",
    subtitle: "500W Irrigation System",
    country: "Kenya",
    countryCode: "ke",
    price: "ETB 45,000",
    numericPrice: 45000,
    rating: 4.9,
    reviews: 41,
    image: "/images/solar-water-pump.png",
    category: "Machinery",
    moq: "1 system",
    supplier: {
      name: "Nairobi Solar Tech Ltd",
      verified: true,
      years: 3,
      responseTime: "< 20 mins",
    },
  },
];

const popularServices = [
  { icon: Truck, title: "Freight Forwarding", desc: "Fast & reliable shipping across Africa" },
  { icon: FileText, title: "Customs Clearance", desc: "Hassle-free customs processing" },
  { icon: Package, title: "Export Documentation", desc: "Complete export support" },
  { icon: Warehouse, title: "Warehousing", desc: "Safe & secure storage solutions" },
];

const trustBadges = [
  { icon: ShieldCheck, title: "Verified Businesses", desc: "Trusted & verified sellers across Africa" },
  { icon: Lock, title: "Secure Payments", desc: "Safe & encrypted transactions" },
  { icon: Truck, title: "Fast Shipping", desc: "Reliable delivery across Africa" },
  { icon: Handshake, title: "Trade Assurance", desc: "Protection for buyers and sellers" },
  { icon: Headphones, title: "24/7 Support", desc: "We're here to help you grow" },
];

/* ═══════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function AfricaMarketplacePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const resolvedParams = React.use(searchParams);
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(resolvedParams.category || null);
  const [trackedCategoryParam, setTrackedCategoryParam] = useState(resolvedParams.category);
  const searchQuery = resolvedParams.q || "";

  if (resolvedParams.category !== trackedCategoryParam) {
    setTrackedCategoryParam(resolvedParams.category);
    setSelectedCategory(resolvedParams.category || null);
  }

  // Dynamic Scraped Listings & Sync States
  const [listingsList, setListingsList] = useState<ProductItem[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);

  const mapRawListings = (rawListings: any[]): ProductItem[] => {
    return rawListings.map((item: any) => {
      const cleanPrice = item.price.replace(/[^\d]/g, "");
      const numericPrice = cleanPrice ? parseInt(cleanPrice) : 1200;
      return {
        id: item.id,
        title: item.title,
        subtitle: `${item.seller} • Verified Supplier`,
        country: item.country,
        countryCode: item.countryCode,
        price: item.price,
        numericPrice,
        originalPrice: `ETB ${(numericPrice * 1.15).toFixed(0)}`,
        discount: "-15%",
        rating: 4.8,
        reviews: 12 + (item.title.charCodeAt(0) % 30),
        image: item.image,
        category: item.category,
        moq: item.moq || "10 units",
        supplier: {
          name: item.seller,
          verified: true,
          years: 3,
          responseTime: "< 30 mins"
        }
      };
    });
  };

  // Mount effect to fetch compiled listings database
  useEffect(() => {
    fetch("/api/marketplace/africa/sync")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.listings) {
          setListingsList(mapRawListings(data.listings));
        }
      })
      .catch((err) => console.error("Error loading Africa listings:", err));
  }, []);

  // Background search/category scraper execution trigger
  useEffect(() => {
    let url = `/api/marketplace/africa/sync`;
    const params: string[] = [];
    if (searchQuery) params.push(`q=${encodeURIComponent(searchQuery)}`);
    if (selectedCategory && selectedCategory !== "All") params.push(`category=${encodeURIComponent(selectedCategory)}`);

    if (params.length > 0) {
      url += `?${params.join("&")}`;
      setIsSyncing(true);
      fetch(url, { method: "POST" })
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.newItemsScraped > 0) {
            // Re-fetch listing database
            fetch("/api/marketplace/africa/sync")
              .then((r) => r.json())
              .then((d) => {
                if (d.success && d.listings) {
                  setListingsList(mapRawListings(d.listings));
                  showToast(`🔄 Synced ${data.newItemsScraped} new products from Anka Africa!`);
                }
              });
          }
        })
        .catch((err) => console.error("Error in background sync:", err))
        .finally(() => setIsSyncing(false));
    }
  }, [searchQuery, selectedCategory]);

  const topDeals = useMemo(() => {
    const dynamicDeals = listingsList.filter((p) => p.rating >= 4.8);
    return [...dynamicDeals, ...staticTopDeals];
  }, [listingsList]);

  const featuredProducts = useMemo(() => {
    return [...listingsList, ...staticFeaturedProducts];
  }, [listingsList]);

  // Modals & Drawers state
  const [activeProduct, setActiveProduct] = useState<ProductItem | null>(null);
  const [orderQuantity, setOrderQuantity] = useState<number>(1);
  const [rfqModalProduct, setRfqModalProduct] = useState<ProductItem | null>(null);
  const [chatProduct, setChatProduct] = useState<ProductItem | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  // Cart state
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [toastNotification, setToastNotification] = useState<string | null>(null);

  // RFQ Form state
  const [rfqName, setRfqName] = useState("");
  const [rfqPhone, setRfqPhone] = useState("");
  const [rfqEmail, setRfqEmail] = useState("");
  const [rfqQuantity, setRfqQuantity] = useState("100");
  const [rfqMessage, setRfqMessage] = useState("");
  const [rfqSubmitted, setRfqSubmitted] = useState(false);

  // Chat messages state
  const [chatMessages, setChatMessages] = useState<Array<{ sender: "user" | "supplier"; text: string; time: string }>>([]);
  const [chatInput, setChatInput] = useState("");

  const totalSlides = 4;

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % totalSlides);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const requireAuth = () => {
    if (!session?.user) {
      router.push(`/sign-in?callbackUrl=${encodeURIComponent(pathname || "/marketplace/africa")}`);
      return false;
    }
    return true;
  };

  const showToast = (msg: string) => {
    setToastNotification(msg);
    setTimeout(() => setToastNotification(null), 3500);
  };

  const toggleWishlist = (id: string) => {
    if (!requireAuth()) return;
    setWishlist((prev) => {
      const isExist = prev.includes(id);
      const next = isExist ? prev.filter((x) => x !== id) : [...prev, id];
      showToast(isExist ? "Removed from Wishlist" : "❤️ Added to Wishlist!");
      return next;
    });
  };

  const addToCart = (product: ProductItem, qty: number = 1) => {
    if (!requireAuth()) return;
    setCartItems((prev) => {
      const idx = prev.findIndex((item) => item.product.id === product.id);
      if (idx > -1) {
        const updated = [...prev];
        updated[idx].quantity += qty;
        return updated;
      }
      return [...prev, { product, quantity: qty }];
    });
    showToast(`🛒 Added ${qty}x ${product.title} to Cart!`);
  };

  const updateCartQty = (id: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.product.id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  // Filter products by country or category
  const filteredDeals = useMemo(() => {
    return topDeals.filter((deal) => {
      if (selectedCountry && deal.country !== selectedCountry) return false;
      if (selectedCategory && selectedCategory !== "All" && deal.category !== selectedCategory) return false;
      return true;
    }).slice(0, 8);
  }, [topDeals, selectedCountry, selectedCategory]);

  const filteredFeatured = useMemo(() => {
    return featuredProducts.filter((prod) => {
      if (selectedCountry && prod.country !== selectedCountry) return false;
      if (selectedCategory && selectedCategory !== "All" && prod.category !== selectedCategory) return false;
      return true;
    }).slice(0, 8);
  }, [featuredProducts, selectedCountry, selectedCategory]);

  // Calculate cart total
  const cartTotalNumeric = cartItems.reduce(
    (sum, item) => sum + item.product.numericPrice * item.quantity,
    0
  );
  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleOpenChat = (prod: ProductItem) => {
    setChatProduct(prod);
    setChatMessages([
      {
        sender: "supplier",
        text: `Hello! Thank you for your interest in ${prod.title}. I am representative from ${prod.supplier.name}. How many units are you looking to import?`,
        time: "Just now",
      },
    ]);
  };

  const handleSendMessage = () => {
    if (!chatInput.trim()) return;
    const userText = chatInput;
    setChatMessages((prev) => [
      ...prev,
      { sender: "user", text: userText, time: "Just now" },
    ]);
    setChatInput("");

    // Simulate instant supplier response
    setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        {
          sender: "supplier",
          text: `Thank you for your message! Our trade team will confirm freight rates to your location and send a detailed proforma invoice shortly.`,
          time: "Just now",
        },
      ]);
    }, 1200);
  };

  const handleRfqSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRfqSubmitted(true);
    try {
      await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: rfqName || session?.user?.name || "Pan-African Buyer",
          phone: rfqPhone,
          email: rfqEmail || session?.user?.email || undefined,
          itemRequested: rfqModalProduct?.title || "Pan-African RFQ",
          requestedAmount: rfqQuantity || "100",
          notes: rfqMessage,
          source: "PRODUCT_INQUIRY",
        }),
      });
    } catch (err) {
      console.error("Failed to post Africa RFQ lead:", err);
    }
    setTimeout(() => {
      setRfqSubmitted(false);
      setRfqModalProduct(null);
      showToast("📋 RFQ Sent! Supplier will contact you within 2 hours.");
    }, 1800);
  };

  return (
      <div className="min-h-screen bg-white pb-0">

        {/* Floating Cart Button (Desktop & Mobile) */}
        {totalCartCount > 0 && (
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="fixed bottom-20 right-5 z-40 flex items-center gap-2.5 rounded-full bg-[#15803d] px-5 py-3.5 text-xs font-bold text-white shadow-2xl transition hover:scale-105 hover:bg-[#166534] lg:bottom-8 lg:right-8"
          >
            <ShoppingCart className="h-5 w-5" />
            <span>Cart ({totalCartCount})</span>
            <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-black text-slate-900">
              ETB {cartTotalNumeric.toLocaleString()}
            </span>
          </button>
        )}

        {/* Toast Notification banner */}
        {toastNotification && (
          <div className="fixed top-20 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-bold text-white shadow-2xl animate-in fade-in slide-in-from-top-4">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>{toastNotification}</span>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════
            MOBILE VIEW (lg:hidden) - EXACT MATCH FOR GLOBAL MARKETPLACE MOBILE VIEW
           ════════════════════════════════════════════════════════════ */}
        <div className="lg:hidden bg-[#f4f6f8] min-h-screen pb-0">

          {/* 1. Mobile Search & Category Selector Bar */}
          <div className="bg-white px-3 py-2.5 border-b border-slate-200/80 sticky top-[62px] z-30 shadow-2xs">
            <div className="flex items-center gap-2">
              <MarketplaceSwitcher />

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const inputEl = e.currentTarget.querySelector("input");
                  if (inputEl && inputEl.value.trim()) {
                    window.location.href = `/marketplace/africa?q=${encodeURIComponent(inputEl.value.trim())}`;
                  }
                }}
                className="relative flex-1 flex items-center"
              >
                <input
                  type="text"
                  placeholder="Search products, companies..."
                  className="w-full h-9 pl-3 pr-9 rounded-xl border border-slate-200 bg-white text-xs placeholder-slate-400 focus:outline-none focus:border-[#15803d]"
                />
                <button
                  type="submit"
                  className="absolute right-0 top-0 h-9 w-9 bg-[#15803d] text-white rounded-r-xl flex items-center justify-center hover:bg-[#166534] active:scale-95 transition-all"
                  aria-label="Search"
                >
                  <Search className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>

          {/* 2. Mobile Hero Banner — Exact Match for Home Page / Global Marketplace Hero */}
          <div className="p-3">
            <div className="relative rounded-2xl overflow-hidden bg-[#042110] text-white p-5 shadow-lg border border-emerald-950/80 min-h-[195px]">
              <div className="absolute inset-0 z-0 select-none">
                <Image
                  src="/images/hero-images/africa-market-bg.avif"
                  alt="Africa Trade Map"
                  fill
                  priority
                  className="object-cover opacity-95 object-right sm:object-center"
                  unoptimized
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#042110] via-[#042110]/70 to-transparent z-10" />
              </div>

              <div className="relative z-20 space-y-2.5 max-w-[64%]">
                <div className="space-y-0.5">
                  <h2 className="text-lg sm:text-xl font-extrabold leading-tight tracking-tight text-white">
                    Africa. One Market.<br />
                    Endless Opportunities.
                  </h2>
                  <p className="text-xs sm:text-sm font-bold text-amber-400 leading-tight">
                    Buy, Sell & Grow Across Africa
                  </p>
                </div>

                <p className="text-[9.5px] sm:text-[10.5px] text-slate-300 leading-relaxed font-medium">
                  Connect with verified buyers and suppliers from all 54 African countries.
                </p>

                <div className="flex items-center gap-2 pt-1">
                  <Link
                    href="/marketplace/africa/products"
                    className="px-3.5 py-1.5 rounded-lg bg-[#15803d] hover:bg-[#166534] text-white text-[11px] font-bold whitespace-nowrap shadow-md active:scale-95 transition-all"
                  >
                    Explore Products
                  </Link>
                  <Link
                    href="/onboarding/international-b2b"
                    className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/35 text-white text-[11px] font-bold whitespace-nowrap backdrop-blur-xs active:scale-95 transition-all"
                  >
                    Join as Seller
                  </Link>
                </div>
              </div>

              {/* Carousel Pagination Indicator Dots */}
              <div className="relative z-20 flex items-center justify-center gap-1.5 pt-3.5">
                <span className="w-5 h-1.5 rounded-full bg-[#15803d]" />
                <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
                <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
                <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
              </div>
            </div>
          </div>

          {/* 3. Shop by Category (Scrollable Row) */}
          <div className="bg-white py-4 border-b border-slate-100">
            <div className="mb-3 flex items-center justify-between px-3.5">
              <h3 className="text-sm font-extrabold text-slate-900">Shop by Category</h3>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={async () => {
                    setIsSyncing(true);
                    try {
                      let url = `/api/marketplace/africa/sync`;
                      if (selectedCategory && selectedCategory !== "All") {
                        url += `?category=${encodeURIComponent(selectedCategory)}`;
                      }
                      const res = await fetch(url, { method: "POST" });
                      const data = await res.json();
                      if (data.success) {
                        const r = await fetch("/api/marketplace/africa/sync");
                        const d = await r.json();
                        if (d.success && d.listings) {
                          setListingsList(mapRawListings(d.listings));
                          showToast(`🔄 Synced ${data.newItemsScraped} new products!`);
                        }
                      }
                    } catch (e) {
                      console.error(e);
                    } finally {
                      setIsSyncing(false);
                    }
                  }}
                  className={`text-xs font-bold text-[#15803d] flex items-center gap-1 ${
                    isSyncing ? "opacity-60 cursor-not-allowed" : "hover:underline"
                  }`}
                >
                  <RefreshCw className={`w-3 h-3 ${isSyncing ? "animate-spin" : ""}`} />
                  {isSyncing ? "Syncing..." : "Sync"}
                </button>
                <span className="text-slate-300 text-xs">|</span>
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="text-xs font-bold text-slate-500 hover:underline"
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="flex gap-2.5 overflow-x-auto px-3.5 pb-1 no-scrollbar" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
              {AFRICA_MARKETPLACE_CATEGORIES.map((cat) => {
                const count =
                  topDeals.filter((d) => d.category === cat.id).length +
                  featuredProducts.filter((p) => p.category === cat.id).length;
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(isSelected ? null : cat.id)}
                    className={`flex w-[86px] flex-shrink-0 flex-col items-center gap-2 rounded-2xl border p-3 text-center transition active:scale-95 ${
                      isSelected
                        ? "bg-[#15803d] border-[#15803d] shadow-md"
                        : "bg-white border-slate-200/80 shadow-2xs hover:border-emerald-300"
                    }`}
                  >
                    <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${isSelected ? "bg-white/20 text-white" : "bg-emerald-50 text-[#15803d]"}`}>
                      <cat.icon className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <p className={`text-[10px] font-extrabold leading-tight ${isSelected ? "text-white" : "text-slate-800"}`}>{cat.label}</p>
                      <p className={`text-[8.5px] font-bold mt-0.5 ${isSelected ? "text-white/70" : "text-slate-400"}`}>{count} listing{count === 1 ? "" : "s"}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Shop by Country / Region (Horizontal Row - Exact Match for Image 2) */}
          <div className="bg-white py-4 px-3.5 border-b border-slate-100">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">Shop by Country / Region</h3>
              <Link href="#countries" className="text-xs font-bold text-[#15803d] hover:underline">
                View All
              </Link>
            </div>

            <div className="flex items-center justify-between gap-1 overflow-x-auto scrollbar-none no-scrollbar">
              {countries.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => setSelectedCountry(selectedCountry === c.name ? null : c.name)}
                  className={`flex flex-1 min-w-[50px] flex-col items-center text-center py-1 px-0.5 rounded-xl transition-all ${
                    selectedCountry === c.name
                      ? "bg-emerald-50 text-[#15803d]"
                      : "text-slate-800"
                  }`}
                >
                  {c.code === "all" ? (
                    <div className="w-10 h-7 rounded-md bg-emerald-50 border border-emerald-200/80 flex items-center justify-center mb-1">
                      <Globe className="w-4 h-4 text-[#15803d]" />
                    </div>
                  ) : (
                    <div className="w-10 h-7 rounded-md overflow-hidden border border-slate-200/80 shadow-2xs flex items-center justify-center mb-1 bg-slate-50">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`https://flagcdn.com/w40/${c.code}.png`}
                        srcSet={`https://flagcdn.com/w80/${c.code}.png 2x`}
                        alt={`${c.name} flag`}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  )}
                  <span className="text-[9px] font-bold leading-tight text-slate-800 line-clamp-1">{c.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 5. Top Deals in Africa Horizontal Scroll */}
          <div className="bg-white py-4 px-3.5 border-b border-slate-100 relative">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">Top Deals in Africa</h3>
              <Link href="/marketplace/africa/products" className="text-xs font-bold text-[#15803d] hover:underline">
                View All Deals
              </Link>
            </div>

            <div className="flex overflow-x-auto gap-3.5 pb-2 scrollbar-none">
              {topDeals.map((deal) => (
                <div
                  key={deal.id}
                  className="flex w-[165px] flex-shrink-0 flex-col rounded-2xl bg-white border border-slate-100 shadow-2xs overflow-hidden"
                >
                  <div className="relative h-32 w-full bg-slate-50 flex items-center justify-center p-2">
                    {deal.discount && (
                      <span className="absolute top-2 left-2 z-10 rounded-md bg-[#15803d] px-2 py-0.5 text-[9px] font-black text-white shadow-2xs">
                        {deal.discount}
                      </span>
                    )}
                    <Image
                      src={deal.image}
                      alt={deal.title}
                      fill
                      className="object-contain p-2"
                      unoptimized
                    />
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-0.5">
                      <h4 className="text-[11px] font-bold text-slate-900 line-clamp-1 leading-tight">{deal.title}</h4>
                      <p className="text-[9px] font-semibold text-slate-400 line-clamp-1">{deal.subtitle}</p>
                      <p className="text-[9px] font-bold text-slate-500">{deal.country}</p>
                    </div>
                    <div className="mt-2 space-y-0.5">
                      <p className="text-xs font-black text-[#15803d]">{deal.price}</p>
                      {deal.originalPrice && (
                        <p className="text-[9px] text-slate-400 line-through font-medium">{deal.originalPrice}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Floating Right Chevron Button */}
            <button
              type="button"
              className="absolute -right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white shadow-md border border-slate-200 text-slate-700 flex items-center justify-center z-10"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* 6. 4 Trust Badges Grid (2x2 on small, 4x1 on md) */}
          <div className="bg-white py-4 px-3.5 border-b border-slate-100">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#15803d] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h5 className="text-[11px] font-extrabold text-slate-900 leading-tight">Verified Businesses</h5>
                  <p className="text-[9px] text-slate-500 font-medium">Trusted sellers across Africa</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#15803d] flex items-center justify-center shrink-0">
                  <Lock className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h5 className="text-[11px] font-extrabold text-slate-900 leading-tight">Secure Payments</h5>
                  <p className="text-[9px] text-slate-500 font-medium">Safe & encrypted transactions</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#15803d] flex items-center justify-center shrink-0">
                  <Truck className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h5 className="text-[11px] font-extrabold text-slate-900 leading-tight">Fast Shipping</h5>
                  <p className="text-[9px] text-slate-500 font-medium">Reliable delivery across Africa</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#15803d] flex items-center justify-center shrink-0">
                  <Headphones className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h5 className="text-[11px] font-extrabold text-slate-900 leading-tight">24/7 Support</h5>
                  <p className="text-[9px] text-slate-500 font-medium">We are here to help</p>
                </div>
              </div>
            </div>
          </div>

          {/* 7. Featured Products Horizontal Scroll */}
          <div className="bg-white py-4 px-3.5 border-b border-slate-100 relative">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">Featured Products</h3>
              <Link href="/marketplace/africa/products" className="text-xs font-bold text-[#15803d] hover:underline">
                View All
              </Link>
            </div>

            <div className="flex overflow-x-auto gap-3.5 pb-2 scrollbar-none">
              {featuredProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="flex w-[165px] flex-shrink-0 flex-col rounded-2xl bg-white border border-slate-100 shadow-2xs overflow-hidden relative"
                >
                  <button
                    type="button"
                    onClick={() => toggleWishlist(prod.id)}
                    className="absolute top-2 right-2 z-10 p-1.5 rounded-full bg-white/80 border border-slate-100 text-slate-400 hover:text-red-500 transition"
                  >
                    <Heart className={`w-3.5 h-3.5 ${wishlist.includes(prod.id) ? "fill-red-500 text-red-500" : ""}`} />
                  </button>
                  <div className="relative h-32 w-full bg-slate-50 flex items-center justify-center p-2">
                    <Image
                      src={prod.image}
                      alt={prod.title}
                      fill
                      className="object-contain p-2"
                      unoptimized
                    />
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-0.5">
                      <h4 className="text-[11px] font-bold text-slate-900 line-clamp-1 leading-tight">{prod.title}</h4>
                      <p className="text-[9px] font-semibold text-slate-400 line-clamp-1">{prod.subtitle}</p>
                    </div>
                    <div className="mt-2 space-y-1">
                      <p className="text-xs font-black text-[#15803d]">{prod.price}</p>
                      <div className="flex items-center gap-1 text-[9px]">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        <span className="font-bold text-slate-800">{prod.rating}</span>
                        <span className="text-slate-400">({prod.reviews})</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Floating Right Chevron Button */}
            <button
              type="button"
              className="absolute -right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white shadow-md border border-slate-200 text-slate-700 flex items-center justify-center z-10"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════
            DESKTOP VIEW (hidden lg:block)
           ════════════════════════════════════════════════════════════ */}
        <div className="hidden lg:block">

          {/* HERO SECTION */}
          <section className="relative mx-3 mt-3 overflow-hidden rounded-2xl lg:mx-6 lg:mt-4 lg:rounded-2xl shadow-sm">
          <div className="absolute inset-0">
            <Image
              src="/images/hero-images/africa-market-bg.avif"
              alt="Africa trade map"
              fill
              className="object-cover object-right sm:object-center opacity-100"
              priority
              unoptimized
            />
            {/* Soft subtle green tone fading out to the right */}
            <div className="absolute inset-y-0 left-0 w-[55%] bg-gradient-to-r from-[#042412]/75 via-[#042412]/35 to-transparent z-10 pointer-events-none" />
          </div>

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between px-6 py-8 sm:px-10 lg:py-10 lg:px-12">
            {/* Left content */}
            <div className="lg:max-w-[62%]">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-[2.25rem] lg:leading-tight">
                Africa. One Market. Endless Opportunities.
              </h1>
              <p className="mt-2 text-base font-bold text-[#eab308] sm:text-lg lg:text-[1.15rem]">
                Buy, Sell & Grow Across Africa
              </p>
              <p className="mt-2 max-w-xl text-xs leading-relaxed text-slate-300 sm:text-sm lg:text-[13.5px] lg:leading-normal">
                Connect with verified buyers and suppliers from all 54 African
                countries on Africa&apos;s trusted digital trade platform.
              </p>

              <div className="mt-5 flex items-center gap-3 lg:mt-6">
                <Link
                  href="/marketplace/africa/products"
                  className="rounded-md bg-[#15803d] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#166534] sm:text-sm lg:px-6 lg:py-2.5"
                >
                  Explore Products
                </Link>
                <Link
                  href="/onboarding/international-b2b"
                  className="rounded-md border border-slate-400/60 bg-transparent px-5 py-2.5 text-xs font-bold text-white transition hover:bg-white/10 sm:text-sm lg:px-6 lg:py-2.5"
                >
                  Join as Seller
                </Link>
              </div>

              {/* Stats row with icons */}
              <div className="mt-7 flex flex-wrap items-center gap-6 sm:gap-8 lg:mt-9 lg:gap-8">
                {[
                  { icon: Globe, value: "54", label: "Countries" },
                  { icon: Building2, value: "10K+", label: "Verified Companies" },
                  { icon: Package, value: "500K+", label: "Products" },
                  { icon: Users, value: "1M+", label: "Trade Connections" },
                ].map((stat) => (
                  <div key={stat.label} className="flex items-center gap-2.5">
                    <stat.icon className="h-5 w-5 text-[#22c55e] flex-shrink-0" />
                    <div>
                      <p className="text-sm font-extrabold text-white leading-tight lg:text-base">
                        {stat.value}
                      </p>
                      <p className="text-[10px] font-medium text-slate-300 lg:text-[11px]">
                        {stat.label}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Desktop: Top Categories sidebar card (Exact Match for African Green Colors & Global Glassmorphism Card) */}
            <div className="hidden lg:block lg:w-[270px] xl:w-[280px]">
              <div className="w-full rounded-xl bg-white/10 dark:bg-slate-900/40 backdrop-blur-md shadow-2xl p-4 space-y-2.5 border border-white/20 dark:border-slate-700/50 text-white">
                <div className="flex items-center justify-between pb-2 border-b border-white/15">
                  <h3 className="text-xs font-black text-white uppercase tracking-wider">
                    Top Categories in Africa
                  </h3>
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={async () => {
                      setIsSyncing(true);
                      try {
                        let url = `/api/marketplace/africa/sync`;
                        if (selectedCategory && selectedCategory !== "All") {
                          url += `?category=${encodeURIComponent(selectedCategory)}`;
                        }
                        const res = await fetch(url, { method: "POST" });
                        const data = await res.json();
                        if (data.success) {
                          const r = await fetch("/api/marketplace/africa/sync");
                          const d = await r.json();
                          if (d.success && d.listings) {
                            setListingsList(mapRawListings(d.listings));
                            showToast(`🔄 Synced ${data.newItemsScraped} new products!`);
                          }
                        }
                      } catch (e) {
                        console.error(e);
                      } finally {
                        setIsSyncing(false);
                      }
                    }}
                    className={`text-[10px] font-black text-[#22c55e] flex items-center gap-1 bg-white/10 hover:bg-white/20 px-2 py-0.5 rounded transition ${
                      isSyncing ? "opacity-60 cursor-not-allowed" : ""
                    }`}
                  >
                    <RefreshCw className={`w-2.5 h-2.5 ${isSyncing ? "animate-spin" : ""}`} />
                    {isSyncing ? "Syncing..." : "Sync"}
                  </button>
                </div>

                <ul className="space-y-0.5 max-h-[340px] overflow-y-auto pr-0.5 no-scrollbar" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
                  {AFRICA_MARKETPLACE_CATEGORIES.map((cat) => (
                    <li key={cat.id}>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedCategory(
                            selectedCategory === cat.id ? null : cat.id
                          )
                        }
                        className={`flex items-center justify-between w-full py-1.5 px-2 rounded-lg text-xs font-bold transition-all duration-200 group text-left ${
                          selectedCategory === cat.id
                            ? "bg-[#15803d]/40 text-[#22c55e] border border-[#22c55e]/30"
                            : "text-slate-100 hover:text-[#22c55e] hover:bg-white/15"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <cat.icon className="h-4 w-4 text-[#22c55e] flex-shrink-0 group-hover:scale-110 transition-transform" />
                          <span className="group-hover:translate-x-0.5 transition-transform">{cat.label}</span>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 text-[#22c55e] opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                      </button>
                    </li>
                  ))}
                </ul>

                <div className="pt-1 border-t border-white/15">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-400 hover:text-emerald-300 hover:underline pt-0.5 group"
                  >
                    <span>{selectedCategory ? "Show All Categories" : "View All Categories"}</span>
                    <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Carousel indicator dots */}
          <div className="relative z-10 flex items-center justify-center gap-1.5 pb-4">
            {Array.from({ length: totalSlides }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setCurrentSlide(i)}
                className={`h-2 rounded-full transition-all ${
                  i === currentSlide
                    ? "w-6 bg-[#22c55e]"
                    : "w-2 bg-white"
                }`}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════
            ACTIVE FILTER BAR (If country or category selected)
           ════════════════════════════════════════════════════════════ */}
        {(selectedCountry || (selectedCategory && selectedCategory !== "All")) && (
          <div className="mx-4 mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 p-3 border border-amber-200/60 lg:mx-8">
            <span className="flex items-center gap-1 text-xs font-bold text-amber-900">
              <Filter className="h-3.5 w-3.5" /> Active Filters:
            </span>
            {selectedCountry && (
              <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-800 shadow-sm border border-amber-200">
                Country: <strong>{selectedCountry}</strong>
                <button
                  type="button"
                  onClick={() => setSelectedCountry(null)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            )}
            {selectedCategory && selectedCategory !== "All" && (
              <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-800 shadow-sm border border-amber-200">
                Category: <strong>{selectedCategory}</strong>
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setSelectedCountry(null);
                setSelectedCategory(null);
              }}
              className="text-xs font-bold text-[#15803d] hover:underline ml-auto"
            >
              Clear All Filters
            </button>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════
            SHOP BY CATEGORY (Mobile only)
           ════════════════════════════════════════════════════════════ */}
        <section className="pt-6 lg:hidden">
          <div className="flex items-center justify-between px-4">
            <h2 className="text-sm font-bold text-slate-900">Shop by Category</h2>
            <button
              type="button"
              onClick={() => setSelectedCategory(null)}
              className="text-xs font-semibold text-[#1a6b3c]"
            >
              Reset
            </button>
          </div>
          <div className="mt-4 flex gap-2.5 overflow-x-auto px-4 pb-1 no-scrollbar" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
            {AFRICA_MARKETPLACE_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(isSelected ? null : cat.id)}
                  className={`flex w-[78px] flex-shrink-0 flex-col items-center gap-2 text-center group rounded-2xl p-2 transition ${
                    isSelected ? "ring-2 ring-[#15803d] bg-emerald-50/60" : ""
                  }`}
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 transition-transform group-hover:scale-105">
                    <cat.icon className="h-5 w-5 text-[#15803d]" />
                  </div>
                  <span className="text-[10px] font-semibold leading-tight text-slate-700">
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════
            SHOP BY COUNTRY / REGION
           ════════════════════════════════════════════════════════════ */}
        <section className="px-4 pt-6 lg:px-8 lg:pt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 lg:text-[15px]">
              Shop by Country / Region
            </h2>
            <button
              type="button"
              onClick={() => setSelectedCountry(null)}
              className="flex items-center gap-1 text-xs font-semibold text-[#1a6b3c] lg:text-[13px]"
            >
              {selectedCountry ? "Show All Countries" : "View All Countries"} <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-4 flex items-center gap-4 overflow-x-auto pb-2 scrollbar-hide lg:mt-5 lg:gap-0 lg:justify-between lg:overflow-visible lg:pb-0">
            {countries.map((c) => {
              const isSelected = selectedCountry === c.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() =>
                    setSelectedCountry(isSelected ? null : c.name)
                  }
                  className={`flex flex-shrink-0 items-center gap-2 rounded-lg px-2 py-1.5 transition lg:flex-shrink ${
                    isSelected
                      ? "bg-[#15803d] text-white shadow-md"
                      : "hover:bg-gray-100 text-slate-700"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`https://flagcdn.com/w40/${c.code}.png`}
                    srcSet={`https://flagcdn.com/w80/${c.code}.png 2x`}
                    alt={`${c.name} flag`}
                    className="h-5 w-7 rounded-[3px] object-cover shadow-sm ring-1 ring-black/5 lg:h-6 lg:w-8"
                    loading="lazy"
                  />
                  <span className={`text-[11px] font-semibold lg:text-[12px] ${isSelected ? "text-white font-bold" : ""}`}>
                    {c.name}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setSelectedCountry(null)}
              className="flex flex-shrink-0 items-center gap-2 text-center lg:flex-shrink lg:px-1"
            >
              <div className="flex h-6 w-8 items-center justify-center rounded-[3px] bg-[#1a6b3c]/10 shadow-sm ring-1 ring-[#1a6b3c]/15">
                <Globe className="h-3.5 w-3.5 text-[#1a6b3c]" />
              </div>
              <span className="text-[10px] font-bold text-[#1a6b3c] leading-tight lg:text-[11px]">
                All 54<br />Countries
              </span>
            </button>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════
            TRUST BADGES
           ════════════════════════════════════════════════════════════ */}
        <section className="mt-6 border-y border-gray-100 bg-[#f8faf8] px-4 py-4 lg:mt-8 lg:px-8 lg:py-5">
          <div className="flex items-center gap-5 overflow-x-auto scrollbar-hide lg:justify-between lg:gap-0">
            {trustBadges.map((badge) => (
              <div
                key={badge.title}
                className="flex flex-shrink-0 items-center gap-2.5 lg:flex-shrink lg:gap-3"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#1a6b3c]/15 bg-[#1a6b3c]/8 lg:h-10 lg:w-10">
                  <badge.icon className="h-4 w-4 text-[#1a6b3c] lg:h-[18px] lg:w-[18px]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-800 lg:text-xs">
                    {badge.title}
                  </p>
                  <p className="hidden text-[10px] text-slate-500 lg:block lg:text-[11px]">
                    {badge.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════
            MOBILE: Top Deals
           ════════════════════════════════════════════════════════════ */}
        <section className="px-4 pt-6 lg:hidden">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Top Deals in Africa</h2>
            <span className="text-xs font-semibold text-[#1a6b3c]">
              {filteredDeals.length} Deals Available
            </span>
          </div>
          <div className="relative mt-3 flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {filteredDeals.map((deal) => (
              <DealCard
                key={deal.id}
                deal={deal}
                onClick={() => {
                  setActiveProduct(deal);
                  setOrderQuantity(1);
                }}
              />
            ))}
          </div>
          {filteredDeals.length === 0 && (
            <div className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-white py-8 text-center">
              <p className="text-xs font-bold text-slate-500">No deals in this category yet — check back soon.</p>
            </div>
          )}
        </section>

        {/* ════════════════════════════════════════════════════════════
            MOBILE: Featured Products
           ════════════════════════════════════════════════════════════ */}
        <section className="px-4 pt-6 lg:hidden" id="explore">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Featured Products</h2>
            <span className="text-xs font-semibold text-[#1a6b3c]">
              {filteredFeatured.length} Products
            </span>
          </div>
          {filteredFeatured.length === 0 && (
            <div className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-white py-8 text-center">
              <p className="text-xs font-bold text-slate-500">No products in this category yet — check back soon.</p>
            </div>
          )}
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {filteredFeatured.map((product) => (
              <FeaturedCard
                key={product.id}
                product={product}
                wishlist={wishlist}
                toggleWishlist={toggleWishlist}
                onClick={() => {
                  setActiveProduct(product);
                  setOrderQuantity(1);
                }}
              />
            ))}
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════
            DESKTOP: 3-Column Layout
            Left: Top Deals | Center: Featured Products | Right: Popular Services
           ════════════════════════════════════════════════════════════ */}
        <section className="hidden px-8 pt-8 lg:block" id="explore">
          <div className="grid grid-cols-[1fr_1.4fr_0.8fr] gap-6 xl:gap-8">

            {/* ─── LEFT: Top Deals in Africa ─── */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[15px] font-bold text-slate-900">Top Deals in Africa</h2>
                <span className="text-[11px] font-semibold text-[#1a6b3c]">
                  {filteredDeals.length} Active Deals
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {filteredDeals.map((deal) => (
                  <DealCard
                    key={deal.id}
                    deal={deal}
                    onClick={() => {
                      setActiveProduct(deal);
                      setOrderQuantity(1);
                    }}
                  />
                ))}
              </div>
            </div>

            {/* ─── CENTER: Featured Products (2 rows of 4 cards) ─── */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[15px] font-bold text-slate-900">Featured Products</h2>
                <span className="text-[11px] font-semibold text-[#1a6b3c]">
                  {filteredFeatured.length} Products Available
                </span>
              </div>
              <div className="grid grid-cols-4 gap-3">
                {filteredFeatured.map((product) => (
                  <FeaturedCard
                    key={product.id}
                    product={product}
                    wishlist={wishlist}
                    toggleWishlist={toggleWishlist}
                    onClick={() => {
                      setActiveProduct(product);
                      setOrderQuantity(1);
                    }}
                  />
                ))}
              </div>
            </div>

            {/* ─── RIGHT: Popular Services ─── */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[15px] font-bold text-slate-900">Popular Services</h2>
                <Link href="/services" className="flex items-center gap-1 text-[11px] font-semibold text-[#1a6b3c]">
                  All Services <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {popularServices.map((svc) => (
                  <div
                    key={svc.title}
                    className="rounded-xl border border-gray-100 bg-white p-3.5 shadow-sm hover:shadow-md transition cursor-pointer"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1a6b3c]/8 mb-2.5">
                      <svc.icon className="h-4 w-4 text-[#1a6b3c]" />
                    </div>
                    <p className="text-[12px] font-bold text-slate-900 leading-tight">{svc.title}</p>
                    <p className="mt-0.5 text-[10px] text-slate-500 leading-snug">{svc.desc}</p>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════
            FEATURED VERIFIED SUPPLIERS ACROSS AFRICA
           ════════════════════════════════════════════════════════════ */}
        <section className="hidden px-8 pt-8 lg:block">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[15px] font-bold text-slate-900">Featured Verified African Suppliers</h2>
              <p className="text-xs text-slate-500">Bureau Veritas & AfCFTA Certified Exporting Enterprises</p>
            </div>
            <Link href="/onboarding/international-b2b" className="text-xs font-bold text-[#15803d] hover:underline">
              Register as Verified Supplier →
            </Link>
          </div>

          <div className="grid grid-cols-4 gap-4">
            {[
              {
                name: "Dangote Agri Machinery Ltd",
                country: "Nigeria",
                code: "ng",
                category: "Machinery & Equipment",
                products: "48 Products Listed",
                years: "8 Yrs Verified",
                logo: "👑",
              },
              {
                name: "BunaTale Specialty Coffee PLC",
                country: "Ethiopia",
                code: "et",
                category: "Agriculture & Agro",
                products: "24 Products Listed",
                years: "9 Yrs Verified",
                logo: "☕",
              },
              {
                name: "Ashanti Cocoa & Spice Co-op",
                country: "Ghana",
                code: "gh",
                category: "Raw Agricultural Commodities",
                products: "36 Products Listed",
                years: "12 Yrs Verified",
                logo: "🌱",
              },
              {
                name: "Marrakech Leather Guild",
                country: "Morocco",
                code: "ma",
                category: "Textiles & Leather Crafts",
                products: "52 Products Listed",
                years: "7 Yrs Verified",
                logo: "🏺",
              },
            ].map((supplier, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl">{supplier.logo}</span>
                    <span className="flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-[#15803d]">
                      <BadgeCheck className="h-3.5 w-3.5" /> Verified
                    </span>
                  </div>
                  <h4 className="text-xs font-extrabold text-slate-900 leading-tight">{supplier.name}</h4>
                  <p className="text-[10px] text-slate-500 mt-1 flex items-center gap-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`https://flagcdn.com/w40/${supplier.code}.png`}
                      alt={supplier.country}
                      className="h-3 w-4 rounded-[2px]"
                    />
                    {supplier.country} • {supplier.category}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-2 text-[10px] text-slate-500">
                  <span>{supplier.products}</span>
                  <span className="font-bold text-slate-700">{supplier.years}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════
            BOTTOM CTA BAR
           ════════════════════════════════════════════════════════════ */}
        <section className="mt-8 hidden bg-[#0d4d27] px-8 py-5 lg:block">
          <div className="mx-auto flex max-w-[1400px] items-center justify-between">
            <div>
              <h3 className="text-lg font-extrabold text-white">
                Grow Your Business in Africa
              </h3>
              <p className="text-xs text-white/50">
                Join thousands of businesses already trading across Africa.
              </p>
            </div>
            <div className="flex items-center gap-8">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10">
                  <User className="h-4 w-4 text-white/80" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">Create Your Free Account</p>
                  <p className="text-[10px] text-white/40">Get started in minutes</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10">
                  <ShoppingBag className="h-4 w-4 text-white/80" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">List Your Products</p>
                  <p className="text-[10px] text-white/40">Reach buyers across Africa</p>
                </div>
              </div>
              <Link
                href="/onboarding/international-b2b"
                className="rounded-lg bg-[#f97316] px-6 py-3 text-sm font-bold text-white shadow transition hover:bg-[#ea580c]"
              >
                Join TradeEthiopia →
              </Link>
            </div>
          </div>
        </section>

        {/* WORLD-CLASS MARKETPLACE FOOTER */}
        <MarketplaceFooter />
      </div>

      {/* ════════════════════════════════════════════════════════════
          PRODUCT DETAIL / QUICK VIEW MODAL
         ════════════════════════════════════════════════════════════ */}
      {activeProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in">
          <div className="relative w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl my-8">
            <button
              type="button"
              onClick={() => setActiveProduct(null)}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Product Image */}
              <div className="relative aspect-square w-full rounded-xl bg-gray-50 border border-gray-100 overflow-hidden">
                <Image
                  src={activeProduct.image}
                  alt={activeProduct.title}
                  fill
                  className="object-contain p-6"
                  unoptimized
                />
                <span className="absolute top-3 left-3 rounded-md bg-[#15803d] px-2 py-1 text-[10px] font-bold text-white uppercase tracking-wider">
                  {activeProduct.category}
                </span>
              </div>

              {/* Product Info */}
              <div className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#15803d] flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {activeProduct.country}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="text-xs text-slate-500">MOQ: {activeProduct.moq}</span>
                  </div>

                  <h2 className="mt-1 text-xl font-extrabold text-slate-900">
                    {activeProduct.title}
                  </h2>
                  <p className="text-xs text-slate-500">{activeProduct.subtitle}</p>

                  {/* Supplier Info Badge */}
                  <div className="mt-3 flex items-center gap-2.5 rounded-lg bg-emerald-50 p-2.5 border border-emerald-100">
                    <BadgeCheck className="h-5 w-5 text-[#15803d]" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {activeProduct.supplier.name}
                      </p>
                      <p className="text-[10px] text-slate-600">
                        Gold Verified Supplier • {activeProduct.supplier.years} Yrs • Replies {activeProduct.supplier.responseTime}
                      </p>
                    </div>
                  </div>

                  {/* Price */}
                  <div className="mt-4">
                    <p className="text-2xl font-black text-[#15803d]">
                      {activeProduct.price}
                    </p>
                    {activeProduct.originalPrice && (
                      <p className="text-xs text-slate-400 line-through">
                        {activeProduct.originalPrice}
                      </p>
                    )}
                  </div>

                  {/* Wholesale Pricing Tiers */}
                  <div className="mt-3 space-y-1 rounded-lg bg-gray-50 p-3 border border-gray-100">
                    <p className="text-[11px] font-bold text-slate-700">Volume Wholesale Pricing:</p>
                    <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-600">
                      <div>
                        <span className="font-bold">1 - 10 units:</span>
                        <br />Standard
                      </div>
                      <div>
                        <span className="font-bold text-[#15803d]">11 - 50 units:</span>
                        <br />-10% Discount
                      </div>
                      <div>
                        <span className="font-bold text-[#15803d]">50+ units:</span>
                        <br />-20% Discount
                      </div>
                    </div>
                  </div>

                  {/* Quantity selector */}
                  <div className="mt-4 flex items-center gap-3">
                    <span className="text-xs font-bold text-slate-700">Quantity:</span>
                    <div className="flex items-center rounded-lg border border-gray-200 bg-gray-50">
                      <button
                        type="button"
                        onClick={() => setOrderQuantity((q) => Math.max(1, q - 1))}
                        className="px-2.5 py-1 text-slate-600 hover:bg-gray-200 rounded-l-lg"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-3 py-1 text-xs font-bold text-slate-900">
                        {orderQuantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setOrderQuantity((q) => q + 1)}
                        className="px-2.5 py-1 text-slate-600 hover:bg-gray-200 rounded-r-lg"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-6 space-y-2">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        addToCart(activeProduct, orderQuantity);
                        setActiveProduct(null);
                      }}
                      className="flex-1 rounded-lg bg-[#15803d] px-4 py-2.5 text-xs font-bold text-white shadow transition hover:bg-[#166534] flex items-center justify-center gap-2"
                    >
                      <ShoppingCart className="h-4 w-4" /> Add to Cart
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRfqModalProduct(activeProduct);
                        setActiveProduct(null);
                      }}
                      className="flex-1 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-900 shadow transition hover:bg-amber-400 flex items-center justify-center gap-2"
                    >
                      <FileSpreadsheet className="h-4 w-4" /> Request Quote (RFQ)
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      handleOpenChat(activeProduct);
                      setActiveProduct(null);
                    }}
                    className="w-full rounded-lg border border-slate-300 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="h-4 w-4 text-[#15803d]" /> Chat Live with Supplier
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════
          REQUEST FOR QUOTE (RFQ) MODAL
         ════════════════════════════════════════════════════════════ */}
      {rfqModalProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setRfqModalProduct(null)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-[#15803d]" /> Pan-African RFQ Quote Request
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Send formal quotation inquiry to <strong>{rfqModalProduct.supplier.name}</strong>
            </p>

            <form onSubmit={handleRfqSubmit} className="mt-4 space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-700">Product</label>
                <input
                  type="text"
                  readOnly
                  tabIndex={-1}
                  value={rfqModalProduct.title}
                  className="w-full rounded-lg border border-gray-200 bg-gray-50/80 px-3 py-2 text-xs font-bold text-slate-800 cursor-not-allowed select-none outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Order Quantity</label>
                  <input
                    type="text"
                    required
                    value={rfqQuantity}
                    onChange={(e) => setRfqQuantity(e.target.value)}
                    placeholder="1 units"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-[#15803d] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700">Destination Port</label>
                  <input
                    type="text"
                    readOnly
                    tabIndex={-1}
                    value="Ethiopia"
                    className="w-full rounded-lg border border-gray-200 bg-gray-50/80 px-3 py-2 text-xs font-semibold text-slate-800 cursor-not-allowed select-none outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700">Specific Requirements / Notes</label>
                <textarea
                  rows={3}
                  required
                  placeholder="State target delivery date, custom packaging, or tariff preferences..."
                  value={rfqMessage}
                  onChange={(e) => setRfqMessage(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs focus:border-[#15803d] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={rfqSubmitted}
                className="w-full rounded-lg bg-[#15803d] py-3 text-xs font-bold text-white shadow hover:bg-[#166534] disabled:opacity-50 transition-all"
              >
                {rfqSubmitted ? "Submitting Request..." : "Send RFQ Inquiry →"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════
          LIVE SUPPLIER CHAT DRAWER
         ════════════════════════════════════════════════════════════ */}
      {chatProduct && (
        <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white shadow-2xl border-l border-gray-200 flex flex-col animate-in slide-in-from-right">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gray-200 bg-[#062c16] p-4 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 font-bold text-white text-sm">
                {chatProduct.supplier.name.charAt(0)}
              </div>
              <div>
                <p className="text-xs font-bold leading-tight">{chatProduct.supplier.name}</p>
                <p className="text-[10px] text-emerald-300 flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  Online • Replies in {chatProduct.supplier.responseTime}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setChatProduct(null)}
              className="text-white/80 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Product bar */}
          <div className="flex items-center justify-between bg-gray-50 px-4 py-2 border-b border-gray-200 text-xs">
            <span className="font-bold text-slate-800 truncate">{chatProduct.title}</span>
            <span className="font-extrabold text-[#15803d]">{chatProduct.price}</span>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
            {chatMessages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs shadow-sm ${
                    msg.sender === "user"
                      ? "bg-[#15803d] text-white rounded-br-none"
                      : "bg-white text-slate-800 border border-gray-100 rounded-bl-none"
                  }`}
                >
                  <p>{msg.text}</p>
                  <span className={`text-[9px] block mt-1 ${msg.sender === "user" ? "text-emerald-200 text-right" : "text-slate-400"}`}>
                    {msg.time}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Input Bar */}
          <div className="border-t border-gray-200 p-3 bg-white flex items-center gap-2">
            <input
              type="text"
              placeholder="Ask supplier about shipping, discounts..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
              className="flex-1 rounded-full border border-gray-300 px-4 py-2 text-xs focus:border-[#15803d] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSendMessage}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#15803d] text-white hover:bg-[#166534]"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════
          SHOPPING CART SLIDE-OVER DRAWER
         ════════════════════════════════════════════════════════════ */}
      {cartDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md bg-white shadow-2xl flex flex-col h-full animate-in slide-in-from-right">
            <div className="flex items-center justify-between border-b border-gray-200 p-4">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-[#15803d]" /> Shopping Cart ({totalCartCount})
              </h3>
              <button
                type="button"
                onClick={() => setCartDrawerOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {cartItems.length === 0 ? (
                <div className="py-16 text-center text-slate-400">
                  <ShoppingCart className="h-12 w-12 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm font-semibold">Your cart is empty</p>
                  <p className="text-xs">Click on any product to add items to your cart.</p>
                </div>
              ) : (
                cartItems.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex items-center gap-3 rounded-xl border border-gray-100 p-3 shadow-sm"
                  >
                    <div className="relative h-16 w-16 rounded-lg bg-gray-50 flex-shrink-0">
                      <Image
                        src={item.product.image}
                        alt={item.product.title}
                        fill
                        className="object-contain p-2"
                        unoptimized
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {item.product.title}
                      </p>
                      <p className="text-[10px] text-slate-500">{item.product.country}</p>
                      <p className="text-xs font-extrabold text-[#15803d]">
                        {item.product.price}
                      </p>
                    </div>

                    <div className="flex items-center rounded-md border border-gray-200">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.product.id, -1)}
                        className="px-2 py-0.5 text-xs font-bold text-slate-600 hover:bg-gray-100"
                      >
                        -
                      </button>
                      <span className="px-2 py-0.5 text-xs font-bold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.product.id, 1)}
                        className="px-2 py-0.5 text-xs font-bold text-slate-600 hover:bg-gray-100"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cartItems.length > 0 && (
              <div className="border-t border-gray-200 p-4 bg-gray-50 space-y-3">
                <div className="space-y-1.5 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-bold text-slate-900">ETB {cartTotalNumeric.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Estimated Shipping & Escrow Fee</span>
                    <span className="text-[#15803d] font-bold">Calculated at Checkout</span>
                  </div>
                </div>

                <Link
                  href="/cart"
                  onClick={() => setCartDrawerOpen(false)}
                  className="w-full rounded-lg bg-[#15803d] py-3 text-xs font-bold text-white shadow-lg transition hover:bg-[#166534] flex items-center justify-center gap-2"
                >
                  Proceed to Escrow Checkout →
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   SUB-COMPONENTS
   ═══════════════════════════════════════════════════════════════ */

function DealCard({
  deal,
  onClick,
}: {
  deal: ProductItem;
  onClick: () => void;
}) {
  return (
    <Link
      href={`/marketplace/africa/product/${deal.id}`}
      className="group relative flex-shrink-0 w-[155px] cursor-pointer overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm transition hover:shadow-md lg:w-auto"
    >
      <span className="absolute left-2 top-2 z-10 rounded-md bg-red-500 px-1.5 py-0.5 text-[9px] font-bold text-white">
        {deal.discount}
      </span>
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-gray-50">
        <Image
          src={deal.image}
          alt={deal.title}
          fill
          className="object-contain p-3 transition-transform group-hover:scale-105"
          unoptimized
        />
      </div>
      <div className="p-2.5">
        <p className="text-[11px] font-bold text-slate-900 leading-tight lg:text-xs group-hover:text-[#15803d]">
          {deal.title}
        </p>
        <p className="text-[10px] text-slate-500 truncate">{deal.subtitle}</p>
        <p className="mt-0.5 text-[9px] text-slate-400">{deal.country}</p>
        <p className="mt-1.5 text-[11px] font-extrabold text-[#15803d] lg:text-xs">
          {deal.price}
        </p>
        {deal.originalPrice && (
          <p className="text-[10px] text-slate-400 line-through">
            {deal.originalPrice}
          </p>
        )}
      </div>
    </Link>
  );
}

function FeaturedCard({
  product,
  wishlist,
  toggleWishlist,
  onClick,
}: {
  product: ProductItem;
  wishlist: string[];
  toggleWishlist: (id: string) => void;
  onClick: () => void;
}) {
  return (
    <Link
      href={`/marketplace/africa/product/${product.id}`}
      className="group relative cursor-pointer overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm transition hover:shadow-md"
    >
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleWishlist(product.id);
        }}
        className="absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/80 shadow-sm transition hover:bg-white"
        aria-label="Add to wishlist"
      >
        <Heart
          className={`h-3.5 w-3.5 transition ${
            wishlist.includes(product.id)
              ? "fill-red-500 text-red-500"
              : "text-gray-400"
          }`}
        />
      </button>

      <div className="relative aspect-square w-full overflow-hidden bg-gray-50">
        <Image
          src={product.image}
          alt={product.title}
          fill
          className="object-contain p-4 transition-transform group-hover:scale-105"
          unoptimized
        />
      </div>
      <div className="p-2.5">
        <p className="text-[11px] font-bold text-slate-900 leading-tight lg:text-xs group-hover:text-[#15803d]">
          {product.title}
        </p>
        <p className="text-[10px] text-slate-500 truncate">{product.subtitle}</p>
        <p className="mt-1.5 text-[11px] font-extrabold text-[#15803d] lg:text-xs">
          {product.price}
        </p>
        <div className="mt-1 flex items-center gap-1">
          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
          <span className="text-[10px] font-semibold text-slate-700">
            {product.rating}
          </span>
          <span className="text-[10px] text-slate-400">
            ({product.reviews})
          </span>
        </div>
      </div>
    </Link>
  );
}

function AfricaMobileTabBar({
  cartCount,
  onOpenCart,
}: {
  cartCount: number;
  onOpenCart: () => void;
}) {
  const pathname = usePathname();
  const tabs = [
    { icon: Home, label: "Home", href: "/marketplace/africa", badge: 0 },
    { icon: LayoutGrid, label: "Categories", href: "#", badge: 0 },
    { icon: ShoppingCart, label: "Cart", onClick: onOpenCart, badge: cartCount },
    { icon: Store, label: "Sell", href: "/onboarding/international-b2b", badge: 0 },
    { icon: User, label: "Account", href: "/mydashboard", badge: 0 },
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 z-50 border-t border-gray-200 bg-white lg:hidden">
      <div className="flex items-center justify-around py-2">
        {tabs.map((tab) => {
          const isActive = pathname === tab.href;
          if (tab.onClick) {
            return (
              <button
                key={tab.label}
                type="button"
                onClick={tab.onClick}
                className="relative flex flex-col items-center gap-0.5 px-3 py-1 text-gray-400 hover:text-[#15803d]"
              >
                <div className="relative">
                  <tab.icon className="h-5 w-5" />
                  {tab.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                      {tab.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-medium">{tab.label}</span>
              </button>
            );
          }
          return (
            <Link
              key={tab.label}
              href={tab.href || "#"}
              className={`relative flex flex-col items-center gap-0.5 px-3 py-1 transition ${
                isActive ? "text-[#15803d]" : "text-gray-400"
              }`}
            >
              <div className="relative">
                <tab.icon className={`h-5 w-5 ${isActive ? "text-[#15803d]" : "text-gray-400"}`} />
              </div>
              <span className={`text-[10px] font-medium ${isActive ? "text-[#15803d]" : "text-gray-400"}`}>
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
      <div className="h-[env(safe-area-inset-bottom)]" />
    </nav>
  );
}
