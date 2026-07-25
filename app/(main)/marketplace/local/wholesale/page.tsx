"use client";

import React, { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  Search,
  Grid,
  List,
  ShieldCheck,
  Package,
  ArrowRight,
  Heart,
  X,
  SlidersHorizontal,
  MapPin,
  Phone,
  PhoneCall,
  Star,
  ShieldAlert,
  ChevronDown,
  ArrowLeft,
  LayoutGrid,
  RefreshCw,
  Building2,
  CheckCircle2,
  FileText,
  MessageSquare,
} from "lucide-react";

import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { LOCAL_B2B_MARKETPLACE_CATEGORIES } from "@/features/marketplaces/data/marketplace-categories";
import { SmartLeadModal } from "@/components/smart-lead-modal";
import { SaveProductButton } from "@/features/buyer-dashboard/components/save-product-button";

interface LocalB2BProductItem {
  id: string;
  companyId?: string | null;
  title: string;
  subtitle: string;
  category: string;
  price: string;
  priceNum: number;
  moq: string;
  unit: string;
  image: string;
  brand: string;
  contact: string;
  district: string;
  city: string;
  condition: string;
  verified: boolean;
  description: string;
  sellerCompany: string;
}

const DISTRICTS_ETHIOPIA = [
  "All Locations",
  "Addis Ababa",
  "Bole",
  "Kality Industrial Zone",
  "Mercato",
  "Adama",
  "Hawassa",
  "Dire Dawa",
  "Bahir Dar",
  "Mekelle",
];

const LOCAL_B2B_CATEGORIES_LIST = [
  { id: "All", label: "All Wholesale Items", icon: LayoutGrid },
  ...LOCAL_B2B_MARKETPLACE_CATEGORIES,
];

// Default sample Local B2B items for rich initial view
const FALLBACK_LOCAL_B2B_ITEMS: LocalB2BProductItem[] = [
  {
    id: "lb2b-101",
    title: "Premium Teff Grain Wholesale (Grade A)",
    subtitle: "Cleaned & Packed White Teff for Bakeries & Distributors",
    category: "Agriculture & Food",
    price: "ETB 7,500 / Quintal",
    priceNum: 7500,
    moq: "20 Quintals",
    unit: "QUINTAL",
    image: "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
    brand: "Abyssinia Agro Supply",
    contact: "+251911223344",
    district: "Adama",
    city: "Adama",
    condition: "Fresh Harvest",
    verified: true,
    description: "Direct farm-gate supply of certified grade-A white Teff. Ideal for commercial mills, food processors, and institutions.",
    sellerCompany: "Abyssinia Agro Processing PLC",
  },
  {
    id: "lb2b-102",
    title: "High-Strength Portland Cement (42.5R Grade)",
    subtitle: "Factory Wholesale Bulk Cement Bags for Construction",
    category: "Construction & Building",
    price: "ETB 1,250 / Bag",
    priceNum: 1250,
    moq: "100 Bags",
    unit: "BAG",
    image: "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
    brand: "Mugher Cement",
    contact: "+251922334455",
    district: "Kality Industrial Zone",
    city: "Addis Ababa",
    condition: "Factory Sealed",
    verified: true,
    description: "High performance 42.5R grade construction cement. Available for immediate dispatch across Addis Ababa and Oromia.",
    sellerCompany: "Capital Building Materials LLC",
  },
  {
    id: "lb2b-103",
    title: "Commercial Coffee Roaster Equipment (50kg Capacity)",
    subtitle: "Heavy-Duty Industrial Roaster for Local Coffee Shops",
    category: "Machinery & Equipment",
    price: "ETB 380,000",
    priceNum: 380000,
    moq: "1 Unit",
    unit: "PIECE",
    image: "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
    brand: "Buna Tech Manufacturing",
    contact: "+251933445566",
    district: "Bole",
    city: "Addis Ababa",
    condition: "Brand New",
    verified: true,
    description: "Locally assembled industrial coffee roaster with digital thermal control and cyclone chaff collector.",
    sellerCompany: "Buna Tech Engineering",
  },
  {
    id: "lb2b-104",
    title: "Ethiopian Cotton Fabric Wholesale Rolls",
    subtitle: "100% Pure Organic Raw Cotton Textile for Garment Factories",
    category: "Textile & Apparel",
    price: "ETB 320 / Meter",
    priceNum: 320,
    moq: "500 Meters",
    unit: "METER",
    image: "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
    brand: "Hawassa Textile Mill",
    contact: "+251944556677",
    district: "Hawassa",
    city: "Hawassa",
    condition: "First Quality",
    verified: true,
    description: "High density woven organic cotton fabric rolls suitable for uniform production, fashion apparel, and home textiles.",
    sellerCompany: "Hawassa Industrial Textile PLC",
  },
];

export default function LocalWholesaleProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; location?: string; category?: string }>;
}) {
  const resolvedParams = React.use(searchParams);
  const router = useRouter();
  const { data: session } = authClient.useSession();

  const initialQuery = resolvedParams.q || "";
  const initialLocation = resolvedParams.location || "All Locations";
  const initialCategory = resolvedParams.category || "All";

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedDistrict, setSelectedDistrict] = useState(initialLocation);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<"newest" | "price-asc" | "price-desc">("newest");
  const [selectedProduct, setSelectedProduct] = useState<LocalB2BProductItem | null>(null);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [inquiryModalOpen, setInquiryModalOpen] = useState(false);
  const [inquiryProduct, setInquiryProduct] = useState<LocalB2BProductItem | null>(null);

  const [liveProducts, setLiveProducts] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/admin/local-products?track=B2B_WHOLESALE&status=Approved")
      .then((res) => res.json())
      .then((data) => {
        if (data.products && Array.isArray(data.products) && data.products.length > 0) {
          setLiveProducts(data.products);
        }
      })
      .catch((err) => console.error("Error fetching local B2B products:", err));
  }, []);

  const masterProducts: LocalB2BProductItem[] = useMemo(() => {
    if (liveProducts.length === 0) return [];

    const mappedLive: LocalB2BProductItem[] = liveProducts.map((p: any) => {
      const cleanPrice = p.price ? String(p.price).replace(/[^\d]/g, "") : "0";
      const priceNum = cleanPrice ? parseInt(cleanPrice, 10) : 0;
      return {
        id: String(p.id),
        companyId: p.companyId || null,
        title: p.title || "Local Wholesale Item",
        subtitle: p.subtitle || `${p.district || p.city || "Ethiopia"} • Wholesale`,
        category: p.category || "Agriculture & Food",
        price: p.price || "Inquire Price",
        priceNum,
        moq: p.moq || "10 Units",
        unit: p.unit || "UNIT",
        image: p.image || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
        brand: p.brand || p.sellerCompany || "Local Manufacturer",
        contact: p.contact || "+251911000000",
        district: p.district || p.city || "Addis Ababa",
        city: p.city || "Addis Ababa",
        condition: p.condition || "Factory Grade",
        verified: Boolean(p.isVerified || p.status === "APPROVED"),
        description: p.description || "Domestic wholesale product available for bulk procurement in Ethiopia.",
        sellerCompany: p.sellerCompany || p.brand || "Verified Local Supplier",
      };
    });

    // Merge live products (newest first) with fallback items
    return mappedLive.reverse();
  }, [liveProducts]);

  const filteredProducts = useMemo(() => {
    const result = masterProducts.filter((item) => {
      const matchesSearch =
        !searchQuery ||
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.sellerCompany.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;

      const matchesLocation =
        selectedDistrict === "All Locations" ||
        item.district.toLowerCase().includes(selectedDistrict.toLowerCase()) ||
        item.city.toLowerCase().includes(selectedDistrict.toLowerCase());

      const matchesVerified = !verifiedOnly || item.verified;

      return matchesSearch && matchesCategory && matchesLocation && matchesVerified;
    });

    if (sortBy === "newest") {
      result.sort((a, b) => {
        const numA = parseInt(String(a.id).replace(/[^\d]/g, ""), 10) || 0;
        const numB = parseInt(String(b.id).replace(/[^\d]/g, ""), 10) || 0;
        return numB - numA;
      });
    } else if (sortBy === "price-asc") {
      result.sort((a, b) => a.priceNum - b.priceNum);
    } else if (sortBy === "price-desc") {
      result.sort((a, b) => b.priceNum - a.priceNum);
    }

    return result;
  }, [masterProducts, searchQuery, selectedCategory, selectedDistrict, sortBy, verifiedOnly]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100">
      {/* --- HERO HEADER --- */}
      <section className="relative overflow-hidden bg-gradient-to-br from-teal-900 via-emerald-900 to-slate-900 py-12 px-4 sm:px-6 lg:px-8 text-white">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-bold text-teal-300 border border-teal-500/30">
                <Building2 className="h-3.5 w-3.5" />
                <span>Local Marketplace • B2B Wholesale</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                Ethiopian Domestic B2B Wholesale & Factory Direct
              </h1>
              <p className="text-sm sm:text-base text-teal-100/90 leading-relaxed">
                Connect directly with verified Ethiopian manufacturers, commercial farms, and bulk suppliers. Order wholesale with transparent ETB pricing and MOQs.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/add-listing?track=B2B_WHOLESALE"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg hover:bg-teal-400 transition"
              >
                <span>Post Wholesale Listing</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Search bar */}
          <div className="mt-8 rounded-2xl bg-white/10 p-3 backdrop-blur-md border border-white/10">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search local wholesale products, factories, or suppliers..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border-0 bg-white px-4 py-3 pl-10 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="rounded-xl border-0 bg-white px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 dark:bg-slate-900 dark:text-white"
              >
                {DISTRICTS_ETHIOPIA.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* --- CONTENT CONTAINER --- */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Categories Bar */}
        <div className="mb-8 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {LOCAL_B2B_CATEGORIES_LIST.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap transition ${
                  isSelected
                    ? "bg-teal-600 text-white shadow-md"
                    : "bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Toolbar Header */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Local Wholesale Products ({filteredProducts.length})
            </h2>
            <p className="text-xs text-slate-500">
              Showing verified domestic Ethiopian B2B wholesale listings
            </p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            >
              <option value="newest">Newest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((prod) => (
            <div
              key={prod.id}
              onClick={() => setSelectedProduct(prod)}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 cursor-pointer"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                <Image
                  src={prod.image}
                  alt={prod.title}
                  fill
                  className="object-cover transition duration-300 group-hover:scale-105"
                  unoptimized
                />
                <div className="absolute right-3 top-3">
                  <SaveProductButton localProductId={prod.id} />
                </div>
                <div className="absolute top-3 left-3 flex flex-col gap-1">
                  <span className="rounded-md bg-teal-600/90 px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider backdrop-blur-sm">
                    MOQ: {prod.moq}
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-teal-600 dark:text-teal-400">
                    {prod.category}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {prod.district}
                  </span>
                </div>

                <h3 className="mb-1 text-sm font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-teal-600 transition">
                  {prod.title}
                </h3>
                <p className="mb-3 text-xs text-slate-500 line-clamp-2">
                  {prod.subtitle}
                </p>

                <div className="mt-auto border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs text-slate-400">Wholesale Price</div>
                      <div className="text-base font-extrabold text-slate-900 dark:text-white">
                        {prod.price}
                      </div>
                    </div>
                    <a
                      href={`tel:${prod.contact}`}
                      onClick={(e) => e.stopPropagation()}
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600 hover:bg-teal-600 hover:text-white transition dark:bg-teal-500/10 dark:text-teal-400"
                    >
                      <Phone className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* --- DETAIL MODAL --- */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900 dark:border dark:border-slate-800 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedProduct(null)}
              className="absolute right-4 top-4 rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex flex-col sm:flex-row gap-6">
              <div className="relative aspect-square w-full sm:w-1/2 rounded-2xl overflow-hidden bg-slate-100">
                <Image
                  src={selectedProduct.image}
                  alt={selectedProduct.title}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>

              <div className="flex flex-1 flex-col justify-between">
                <div>
                  <span className="inline-block rounded-full bg-teal-100 px-3 py-1 text-xs font-bold text-teal-800 dark:bg-teal-900/40 dark:text-teal-300 mb-2">
                    {selectedProduct.category}
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-1">
                    {selectedProduct.title}
                  </h2>
                  <p className="text-xs text-slate-500 mb-3">{selectedProduct.sellerCompany}</p>

                  <div className="mb-4 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50 space-y-1.5">
                    <div className="text-xs text-slate-500">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Location:</span> {selectedProduct.district}, {selectedProduct.city}
                    </div>
                    <div className="text-xs text-slate-500">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">MOQ:</span> {selectedProduct.moq}
                    </div>
                    <div className="text-xs text-slate-500">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Wholesale Price:</span> <span className="text-teal-600 font-bold">{selectedProduct.price}</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                    {selectedProduct.description}
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <a
                    href={`tel:${selectedProduct.contact}`}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 py-3 text-xs font-bold text-white hover:bg-teal-700 transition"
                  >
                    <Phone className="h-4 w-4" />
                    <span>Call Supplier</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setInquiryProduct(selectedProduct);
                      setInquiryModalOpen(true);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border-2 border-teal-600 py-3 text-xs font-bold text-teal-700 hover:bg-teal-50 transition dark:text-teal-400 dark:hover:bg-teal-500/10"
                  >
                    <MessageSquare className="h-4 w-4" />
                    <span>Send Inquiry</span>
                  </button>
                  <SaveProductButton localProductId={selectedProduct.id} className="shrink-0" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <SmartLeadModal
        isOpen={inquiryModalOpen}
        onClose={() => {
          setInquiryModalOpen(false);
          setInquiryProduct(null);
        }}
        defaultItemRequested={inquiryProduct?.title || ""}
        defaultAmount={inquiryProduct?.moq || ""}
        source="PRODUCT_INQUIRY"
        track="local_ecommerce"
        targetCompanyId={inquiryProduct?.companyId || undefined}
        localProductId={inquiryProduct?.id}
      />

      <MarketplaceFooter />
    </div>
  );
}
