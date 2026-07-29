"use client";

import React, { useState, use, useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Star,
  ShieldCheck,
  Truck,
  Lock,
  Globe,
  MapPin,
  Building2,
  BadgeCheck,
  CheckCircle2,
  ShoppingCart,
  MessageCircle,
  FileSpreadsheet,
  ArrowLeft,
  ChevronRight,
  Plus,
  Minus,
  Share2,
  Award,
  PackageCheck,
  Clock,
  Send,
  X,
  FileText,
  ThumbsUp,
  Boxes,
  Anchor,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { SaveProductButton } from "@/features/buyer-dashboard/components/save-product-button";

/* ═══════════════════════════════════════════════════════════════
   PRODUCT DATABASE FOR AFRICA MARKETPLACE
   ═══════════════════════════════════════════════════════════════ */

interface ProductData {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  country: string;
  countryCode: string;
  price: string;
  numericPrice: number;
  originalPrice?: string;
  discount?: string;
  rating: number;
  reviewsCount: number;
  mainImage: string;
  gallery: string[];
  moq: string;
  supplyAbility: string;
  leadTime: string;
  port: string;
  tierPricing: Array<{ min: string; max: string; price: string }>;
  specs: Record<string, string>;
  supplier: {
    name: string;
    logo: string;
    verified: boolean;
    years: number;
    businessType: string;
    responseRate: string;
    onTimeRate: string;
    location: string;
    certifications: string[];
  };
  description: string;
  reviews: Array<{
    id: string;
    userName: string;
    userCountry: string;
    userCode: string;
    rating: number;
    date: string;
    comment: string;
  }>;
}

const productDatabase: Record<string, ProductData> = {
  "deal-1": {
    id: "deal-1",
    title: "100HP Heavy Duty Agricultural Tractor",
    subtitle: "4WD Diesel Engine with Full Hydraulic Attachments & Accessories",
    category: "Machinery & Equipment",
    country: "Nigeria",
    countryCode: "ng",
    price: "ETB 2,850,000",
    numericPrice: 2850000,
    originalPrice: "ETB 3,360,000",
    discount: "-15%",
    rating: 4.9,
    reviewsCount: 42,
    mainImage: "/images/tractor-100hp.png",
    gallery: ["/images/tractor-100hp.png", "/images/rice-milling-machine.png", "/images/solar-water-pump.png"],
    moq: "1 unit",
    supplyAbility: "50 units / month",
    leadTime: "10-15 business days",
    port: "Lagos Port / Port Harcourt",
    tierPricing: [
      { min: "1", max: "2 units", price: "ETB 2,850,000" },
      { min: "3", max: "5 units", price: "ETB 2,650,000" },
      { min: "6+", max: "units", price: "ETB 2,400,000" },
    ],
    specs: {
      "Engine Power": "100 HP (73.5 kW)",
      "Drive Type": "4WD Four-Wheel Drive",
      "Fuel Type": "Diesel Euro III Engine",
      "Transmission": "12F + 12R Synchromesh",
      "PTO Speed": "540 / 1000 RPM",
      "Weight": "4,100 kg",
      "Warranty": "2 Years International Warranty",
    },
    supplier: {
      name: "Dangote Agri Machinery Heavy Industries Ltd",
      logo: "👑",
      verified: true,
      years: 8,
      businessType: "Manufacturer & Exporter",
      responseRate: "98.4%",
      onTimeRate: "99.1%",
      location: "Lagos, Nigeria",
      certifications: ["ISO 9001", "CE Certified", "Bureau Veritas Verified"],
    },
    description: "Built for tough African terrains, this 100HP heavy-duty agricultural tractor features high ground clearance, turbocharged fuel efficiency, and universal PTO connections for plows, harrows, and seeders. Ideal for commercial farming enterprises across West and East Africa.",
    reviews: [
      {
        id: "r1",
        userName: "Tewodros Assefa",
        userCountry: "Ethiopia",
        userCode: "et",
        rating: 5,
        date: "May 14, 2026",
        comment: "Excellent machinery. Shipped via Djibouti port in 12 days. Engine performance on heavy black soil in Hawassa has been outstanding.",
      },
      {
        id: "r2",
        userName: "Kwami Mensah",
        userCountry: "Ghana",
        userCode: "gh",
        rating: 5,
        date: "April 28, 2026",
        comment: "Very durable build quality and easy access to spare parts. Dangote team provided online technical training for our operators.",
      },
    ],
  },
  "deal-2": {
    id: "deal-2",
    title: "Premium Grade A Sun-Dried Cocoa Beans",
    subtitle: "100% Organic Raw Cocoa Beans from Ashanti Region",
    category: "Agriculture & Agro",
    country: "Ghana",
    countryCode: "gh",
    price: "ETB 125 / kg",
    numericPrice: 125,
    originalPrice: "ETB 139 / kg",
    discount: "-10%",
    rating: 4.8,
    reviewsCount: 156,
    mainImage: "/images/cocoa-beans.png",
    gallery: ["/images/cocoa-beans.png", "/images/cashew-nuts.png", "/images/coffee.png"],
    moq: "500 kg",
    supplyAbility: "100 Metric Tons / month",
    leadTime: "5-7 business days",
    port: "Tema Port, Accra",
    tierPricing: [
      { min: "500", max: "2,000 kg", price: "ETB 125 / kg" },
      { min: "2,001", max: "10,000 kg", price: "ETB 112 / kg" },
      { min: "10,001+", max: "kg", price: "ETB 98 / kg" },
    ],
    specs: {
      "Bean Count": "95-105 beans per 100g",
      "Moisture Content": "Max 7.5%",
      "Fermentation Rate": "Min 85% fully fermented",
      "Moldy Beans": "Max 2%",
      "Packaging": "60kg Jute Bags / Bulk Containers",
      "Certification": "Rainforest Alliance & Fairtrade",
    },
    supplier: {
      name: "Ashanti Cocoa & Spice Exporters Ltd",
      logo: "🌱",
      verified: true,
      years: 12,
      businessType: "Exporter & Processing Cooperative",
      responseRate: "99.2%",
      onTimeRate: "100%",
      location: "Kumasi, Ghana",
      certifications: ["Fairtrade Certified", "USDA Organic", "GlobalGAP"],
    },
    description: "Hand-harvested and sun-dried in the fertile Ashanti rainforest region, our cocoa beans offer rich chocolate aroma and high cocoa butter content. Fully tested for export compliance to European, Asian, and Pan-African confectionery industries.",
    reviews: [
      {
        id: "r1",
        userName: "Ahmed Mansour",
        userCountry: "Egypt",
        userCode: "eg",
        rating: 5,
        date: "June 02, 2026",
        comment: "Imported 5 tons for our chocolate processing plant in Cairo. Quality parameters matched the laboratory certificate perfectly.",
      },
    ],
  },
};

// Default fallback product if ID not found in static list
const fallbackProduct: ProductData = {
  id: "feat-2",
  title: "BunaTale Single Origin Premium Roast Coffee",
  subtitle: "100% Arabica Coffee Beans from Yirgacheffe Highlands",
  category: "Agriculture & Agro",
  country: "Ethiopia",
  countryCode: "et",
  price: "ETB 850 / kg",
  numericPrice: 850,
  originalPrice: "ETB 980 / kg",
  discount: "-13%",
  rating: 4.9,
  reviewsCount: 210,
  mainImage: "/images/bunatale-coffee.png",
  gallery: ["/images/bunatale-coffee.png", "/images/spices-bundle.png", "/images/honey_jar.png"],
  moq: "10 kg",
  supplyAbility: "25 Metric Tons / month",
  leadTime: "3-5 business days",
  port: "Modjo Dry Port / Bole Airport Cargo",
  tierPricing: [
    { min: "10", max: "50 kg", price: "ETB 850" },
    { min: "51", max: "200 kg", price: "ETB 760" },
    { min: "201+", max: "kg", price: "ETB 680" },
  ],
  specs: {
    "Origin": "Yirgacheffe, Sidama Region",
    "Altitude": "1,900 - 2,200 meters",
    "Process": "Washed & Sun Dried",
    "Roast Level": "Medium Dark Roast",
    "Flavor Notes": "Jasmine, Citrus, Wild Honey",
    "Packaging": "Vacuum Sealed Degassing Bags (1kg)",
  },
  supplier: {
    name: "BunaTale Specialty Coffee Exporters PLC",
    logo: "☕",
    verified: true,
    years: 9,
    businessType: "Producer & Direct Exporter",
    responseRate: "99.8%",
    onTimeRate: "98.7%",
    location: "Addis Ababa, Ethiopia",
    certifications: ["Specialty Coffee Association", "Organic Certified", "ISO 22000"],
  },
  description: "World-renowned Yirgacheffe Arabica coffee, ethically sourced directly from smallholder farmers. Featuring floral jasmine aroma, bright citrus acidity, and a smooth sweet chocolate finish.",
  reviews: [
    {
      id: "r1",
      userName: "Sipho Dlamini",
      userCountry: "South Africa",
      userCode: "za",
      rating: 5,
      date: "June 18, 2026",
      comment: "Unbelievable floral aroma! Our roastery in Cape Town has ordered 500kg. Shipping via Ethiopian Airlines Cargo was super fast.",
    },
  ],
};

/* ═══════════════════════════════════════════════════════════════
   PAGE COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const productId = resolvedParams.id;

  const [listings, setListings] = useState<Record<string, ProductData>>({});

  useEffect(() => {
    fetch(`/api/marketplace/africa/sync?id=${encodeURIComponent(productId)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.listings) {
          const newDb: Record<string, ProductData> = {};
          data.listings.forEach((item: any) => {
            const cleanPrice = item.price.replace(/[^\d]/g, "");
            const numericPrice = cleanPrice ? parseInt(cleanPrice) : 1200;
            
            newDb[item.id] = {
              id: item.id,
              title: item.title,
              subtitle: `${item.seller} • Verified Seller`,
              category: item.category,
              country: item.country,
              countryCode: item.countryCode,
              price: item.price,
              numericPrice,
              originalPrice: `ETB ${(numericPrice * 1.15).toFixed(0)}`,
              discount: "-15%",
              rating: 4.8,
              reviewsCount: 12 + (item.title.charCodeAt(0) % 30),
              mainImage: item.image,
              gallery: [item.image],
              moq: item.moq || "10 units",
              supplyAbility: "1000 units / month",
              leadTime: "7-12 business days",
              port: "Lagos Port / Port of Mombasa / Tema Port",
              tierPricing: [
                { min: "10", max: "49 units", price: item.price },
                { min: "50", max: "99 units", price: `ETB ${(numericPrice * 0.95).toFixed(0)}` },
                { min: "100+", max: "units", price: `ETB ${(numericPrice * 0.90).toFixed(0)}` },
              ],
              specs: {
                "Origin": item.country,
                "Producer": item.seller,
                "Shipping Port": "FOB Africa Ports",
                "Certifications": "Organic Certified, Phytosanitary Certificate",
                "Quality": "Premium Grade Export Quality"
              },
              supplier: {
                name: item.seller,
                logo: "🌟",
                verified: true,
                years: 3,
                businessType: "Exporter / Cooperative",
                responseRate: "97.5%",
                onTimeRate: "98.9%",
                location: `${item.country}`,
                certifications: ["African Trade Certificate", "Phytosanitary Approved"]
              },
              description: item.description || `Premium quality ${item.title} sourced directly from ${item.country}. Produced by ${item.seller} following authentic methods.`,
              reviews: [
                {
                  id: "rev-1",
                  userName: "Abdi K.",
                  userCountry: "Ethiopia",
                  userCode: "et",
                  rating: 5,
                  date: "2026-07-15",
                  comment: "Excellent supplier. Communication was great, and shipping documents were correct."
                }
              ]
            };
          });
          setListings(newDb);
        }
      })
      .catch((err) => console.error("Error loading details sync database:", err));
  }, [productId]);

  const product = useMemo(() => {
    return listings[productId] || productDatabase[productId] || fallbackProduct;
  }, [listings, productId]);

  // Only DB-backed listings can be saved — the hardcoded demo/fallback entries
  // have no africa_products row, so a save would fail a foreign-key check.
  const isSaveableProduct = !!listings[productId];

  const { toast } = useToast();
  const [selectedImage, setSelectedImage] = useState(product.mainImage);

  useEffect(() => {
    setSelectedImage(product.mainImage);
  }, [product.mainImage]);

  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<"specs" | "supplier" | "shipping" | "reviews">("specs");

  // Destination Port Shipping Calculator
  const [destinationCountry, setDestinationCountry] = useState("Ethiopia");

  // RFQ Modal State
  const [rfqModalOpen, setRfqModalOpen] = useState(false);
  const [rfqQuantity, setRfqQuantity] = useState("1 units");
  const [rfqMessage, setRfqMessage] = useState("");
  const [rfqSubmitted, setRfqSubmitted] = useState(false);

  // Chat Drawer State
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    {
      sender: "supplier",
      text: `Hello! I am direct export representative for ${product.supplier.name}. How can I assist your order for ${product.title}?`,
      time: "Just now",
    },
  ]);
  const [chatInput, setChatInput] = useState("");

  const calculatedTotal = product.numericPrice * quantity;

  const handleAddToCart = () => {
    toast({
      title: "🛒 Added to Shopping Cart!",
      description: `${quantity}x ${product.title} has been added.`,
    });
  };

  const handleSendMessage = () => {
    if (!chatInput.trim()) return;
    const text = chatInput;
    setChatMessages((prev) => [...prev, { sender: "user", text, time: "Just now" }]);
    setChatInput("");
    setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        {
          sender: "supplier",
          text: `Thank you for your message! Our export manager will prepare shipping documents to ${destinationCountry} and reply shortly.`,
          time: "Just now",
        },
      ]);
    }, 1200);
  };

  const handleRfqSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRfqSubmitted(true);
    setTimeout(() => {
      setRfqSubmitted(false);
      setRfqModalOpen(false);
      toast({
        title: "📋 RFQ Quotation Submitted!",
        description: `Official quote request ref #RFQ-AFR-${Math.floor(Math.random() * 900000 + 100000)} sent to ${product.supplier.name}.`,
      });
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-slate-50/70 pb-0 pt-4 lg:pt-6">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">

        {/* ── Breadcrumb Bar ── */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mb-4">
          <Link href="/" className="hover:text-[#15803d]">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/marketplace/africa" className="hover:text-[#15803d]">Africa Marketplace</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-700 font-semibold">{product.category}</span>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-900 font-bold truncate max-w-[200px] sm:max-w-none">{product.title}</span>
        </div>

        {/* ════════════════════════════════════════════════════════════
            TOP PRODUCT SECTION (Alibaba / Amazon Style Grid)
           ════════════════════════════════════════════════════════════ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-2xl bg-white p-5 shadow-sm border border-gray-200/80">

          {/* ── Left Column: Media Gallery (5 cols) ── */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="relative aspect-square w-full rounded-xl bg-gray-50 border border-gray-100 overflow-hidden group">
              <Image
                src={selectedImage}
                alt={product.title}
                fill
                className="object-contain p-6 transition-transform duration-300 group-hover:scale-105"
                priority
                unoptimized
              />
              <span className="absolute top-3 left-3 rounded-md bg-[#15803d] px-2.5 py-1 text-[10px] font-bold text-white uppercase tracking-wider shadow">
                {product.country} Verified
              </span>
              {isSaveableProduct && (
                <SaveProductButton
                  africaProductId={productId}
                  className="absolute top-3 right-3 h-9 w-9 shadow"
                />
              )}
            </div>

            {/* Thumbnail switcher */}
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {product.gallery.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(imgUrl)}
                  className={`relative h-16 w-16 flex-shrink-0 rounded-lg border-2 bg-gray-50 overflow-hidden transition ${
                    selectedImage === imgUrl ? "border-[#15803d] ring-2 ring-[#15803d]/20" : "border-gray-200"
                  }`}
                >
                  <Image src={imgUrl} alt="thumbnail" fill className="object-contain p-1.5" unoptimized />
                </button>
              ))}
            </div>

            {/* Trade Security Guarantees */}
            <div className="mt-2 rounded-xl bg-emerald-50/60 p-3.5 border border-emerald-100/80 space-y-2">
              <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#15803d]" /> Pan-African Trade Assurance Included
              </p>
              <ul className="text-[11px] text-slate-600 space-y-1 pl-5 list-disc">
                <li>Payment Protection via Escrow until delivery approval</li>
                <li>Verified quality inspection prior to port dispatch</li>
                <li>AfCFTA Preferential Tariff & Duty Documentation support</li>
              </ul>
            </div>
          </div>

          {/* ── Center Column: Specifications & Pricing (4 cols) ── */}
          <div className="lg:col-span-4 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-gray-100 lg:pl-6 pt-4 lg:pt-0">
            <div>
              {/* Category & Origin */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#15803d] flex items-center gap-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`https://flagcdn.com/w40/${product.countryCode}.png`}
                    alt={product.country}
                    className="h-3.5 w-5 rounded-[2px] object-cover ring-1 ring-black/5"
                  />
                  {product.country}
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-xs text-slate-500">{product.category}</span>
              </div>

              {/* Title */}
              <h1 className="mt-2 text-xl font-extrabold text-slate-900 leading-tight">
                {product.title}
              </h1>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">{product.subtitle}</p>

              {/* Rating & Reviews */}
              <div className="mt-3 flex items-center gap-2">
                <div className="flex items-center text-amber-400">
                  <Star className="h-4 w-4 fill-amber-400" />
                  <span className="ml-1 text-xs font-bold text-slate-900">{product.rating}</span>
                </div>
                <span className="text-xs text-slate-400">({product.reviewsCount} verified reviews)</span>
                <span className="text-slate-300">•</span>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  MoQ: {product.moq}
                </span>
              </div>

              {/* Volume Tiered Price Cards (Alibaba Style) */}
              <div className="mt-5 space-y-2">
                <p className="text-xs font-bold text-slate-800">Tiered Wholesale Pricing:</p>
                <div className="grid grid-cols-3 gap-2">
                  {product.tierPricing.map((tier, idx) => (
                    <div key={idx} className="rounded-lg border border-emerald-100 bg-emerald-50/50 p-2.5 text-center">
                      <p className="text-[10px] font-semibold text-slate-500">
                        {tier.min} - {tier.max}
                      </p>
                      <p className="text-xs font-extrabold text-[#15803d] mt-0.5">
                        {tier.price}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Supplier Header Box */}
              <div className="mt-5 rounded-xl border border-gray-200 bg-gray-50/60 p-3.5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{product.supplier.logo}</span>
                    <div>
                      <p className="text-xs font-bold text-slate-900 flex items-center gap-1">
                        {product.supplier.name}
                        {product.supplier.verified && <BadgeCheck className="h-4 w-4 text-[#15803d]" />}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {product.supplier.businessType} • {product.supplier.years} Years on TradeEthiopia
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[10px] border-t border-gray-200/60 pt-2 text-slate-600">
                  <div>
                    <span className="block font-bold text-slate-900">{product.supplier.responseRate}</span>
                    Response Rate
                  </div>
                  <div>
                    <span className="block font-bold text-slate-900">{product.supplier.onTimeRate}</span>
                    On-Time Delivery
                  </div>
                  <div>
                    <span className="block font-bold text-[#15803d]">Verified</span>
                    AfCFTA Supplier
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* ── Right Column: Order Calculator & Action Box (3 cols) ── */}
          <div className="lg:col-span-3 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-gray-100 lg:pl-6 pt-4 lg:pt-0">
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm space-y-4">

              {/* Price Calculation */}
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Estimated Subtotal</p>
                <p className="text-2xl font-black text-[#15803d]">
                  ETB {calculatedTotal.toLocaleString()}
                </p>
                <p className="text-[10px] text-slate-400">Unit Price: {product.price}</p>
              </div>

              {/* Quantity selector */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">Quantity Order:</label>
                <div className="flex items-center rounded-lg border border-gray-300 bg-gray-50">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-3 py-1.5 text-slate-600 hover:bg-gray-200 rounded-l-lg"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="flex-1 text-center font-bold text-xs text-slate-900">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="px-3 py-1.5 text-slate-600 hover:bg-gray-200 rounded-r-lg"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Destination Port Selector */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">Destination Country:</label>
                <select
                  value={destinationCountry}
                  onChange={(e) => setDestinationCountry(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-[#15803d] focus:outline-none"
                >
                  <option>Ethiopia (Modjo Port / Bole Airport)</option>
                  <option>Kenya (Mombasa Port / Nairobi)</option>
                  <option>Nigeria (Lagos Port)</option>
                  <option>Ghana (Tema Port)</option>
                  <option>Egypt (Alexandria Port)</option>
                  <option>South Africa (Durban Port)</option>
                </select>
              </div>

              {/* Dispatch Window */}
              <div className="flex items-center gap-2 text-[11px] text-slate-600 bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                <Clock className="h-4 w-4 text-[#15803d] flex-shrink-0" />
                <span>Lead Time: <strong>{product.leadTime}</strong></span>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="w-full rounded-lg bg-[#15803d] py-3 text-xs font-bold text-white shadow transition hover:bg-[#166534] flex items-center justify-center gap-2"
                >
                  <ShoppingCart className="h-4 w-4" /> Add to Cart
                </button>

                <button
                  type="button"
                  onClick={() => setRfqModalOpen(true)}
                  className="w-full rounded-lg bg-amber-500 py-3 text-xs font-bold text-slate-900 shadow transition hover:bg-amber-400 flex items-center justify-center gap-2"
                >
                  <FileSpreadsheet className="h-4 w-4" /> Request Official RFQ Quote
                </button>

                <button
                  type="button"
                  onClick={() => setChatOpen(true)}
                  className="w-full rounded-lg border border-slate-300 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2"
                >
                  <MessageCircle className="h-4 w-4 text-[#15803d]" /> Live Chat with Supplier
                </button>
              </div>

            </div>
          </div>

        </div>

        {/* ════════════════════════════════════════════════════════════
            DETAILED TABS SECTION (Specifications, Supplier, Shipping)
           ════════════════════════════════════════════════════════════ */}
        <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm border border-gray-200/80">
          {/* Tab Header */}
          <div className="flex border-b border-gray-200 overflow-x-auto gap-6 pb-2">
            {[
              { id: "specs", label: "Product Specifications & Description" },
              { id: "supplier", label: "Supplier Profile & Factory Info" },
              { id: "shipping", label: "Shipping, Freight & Payment Terms" },
              { id: "reviews", label: `Verified Buyer Reviews (${product.reviewsCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`text-xs font-bold whitespace-nowrap pb-2.5 transition border-b-2 ${
                  activeTab === tab.id
                    ? "border-[#15803d] text-[#15803d]"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="pt-6">

            {/* TAB 1: Specifications */}
            {activeTab === "specs" && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-2">Product Description</h3>
                  <p className="text-xs text-slate-600 leading-relaxed max-w-4xl">
                    {product.description}
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-3">Key Technical Specifications</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 max-w-4xl">
                    {Object.entries(product.specs).map(([key, val]) => (
                      <div key={key} className="flex justify-between py-2 border-b border-gray-100 text-xs">
                        <span className="font-semibold text-slate-500">{key}</span>
                        <span className="font-bold text-slate-900">{val}</span>
                      </div>
                    ))}
                    <div className="flex justify-between py-2 border-b border-gray-100 text-xs">
                      <span className="font-semibold text-slate-500">Port of Loading</span>
                      <span className="font-bold text-slate-900">{product.port}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100 text-xs">
                      <span className="font-semibold text-slate-500">Supply Capacity</span>
                      <span className="font-bold text-slate-900">{product.supplyAbility}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: Supplier Profile */}
            {activeTab === "supplier" && (
              <div className="space-y-4 max-w-4xl">
                <div className="flex items-center gap-4 p-4 rounded-xl bg-gray-50 border border-gray-200">
                  <span className="text-4xl">{product.supplier.logo}</span>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                      {product.supplier.name} <BadgeCheck className="h-4 w-4 text-[#15803d]" />
                    </h3>
                    <p className="text-xs text-slate-500">
                      {product.supplier.location} • {product.supplier.businessType}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2">
                  <div className="p-3 rounded-lg border border-gray-100 bg-white">
                    <p className="text-[10px] text-slate-400">Response Rate</p>
                    <p className="text-sm font-bold text-slate-900">{product.supplier.responseRate}</p>
                  </div>
                  <div className="p-3 rounded-lg border border-gray-100 bg-white">
                    <p className="text-[10px] text-slate-400">On-Time Delivery Rate</p>
                    <p className="text-sm font-bold text-[#15803d]">{product.supplier.onTimeRate}</p>
                  </div>
                  <div className="p-3 rounded-lg border border-gray-100 bg-white">
                    <p className="text-[10px] text-slate-400">Certifications</p>
                    <p className="text-xs font-bold text-slate-900">{product.supplier.certifications.join(", ")}</p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: Shipping & Payment */}
            {activeTab === "shipping" && (
              <div className="space-y-4 max-w-4xl text-xs text-slate-600">
                <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-100 space-y-2">
                  <p className="font-bold text-slate-900 text-sm">Escrow & AfCFTA Trade Terms</p>
                  <p>All payments are securely held in TradeEthiopia Escrow until buyer verifies shipment at destination port.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-gray-200">
                    <p className="font-bold text-slate-900 mb-1">Supported Transport Modes</p>
                    <p>Sea Freight (FCL/LCL), Air Cargo, Cross-border Road Logistics across African corridors.</p>
                  </div>
                  <div className="p-4 rounded-xl border border-gray-200">
                    <p className="font-bold text-slate-900 mb-1">Accepted Payment Methods</p>
                    <p>Letter of Credit (L/C), Telegraphic Transfer (T/T), TeleBirr, Escrow Bank Guarantee.</p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: Reviews */}
            {activeTab === "reviews" && (
              <div className="space-y-4 max-w-4xl">
                {product.reviews.map((rev) => (
                  <div key={rev.id} className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`https://flagcdn.com/w40/${rev.userCode}.png`}
                          alt={rev.userCountry}
                          className="h-3.5 w-5 rounded-[2px]"
                        />
                        <span className="text-xs font-bold text-slate-900">{rev.userName}</span>
                        <span className="text-[10px] text-slate-400">({rev.userCountry})</span>
                      </div>
                      <span className="text-[10px] text-slate-400">{rev.date}</span>
                    </div>
                    <div className="flex items-center text-amber-400">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                      ))}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}

          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════
            FREQUENTLY BOUGHT TOGETHER (Amazon / Alibaba Style Bundle)
           ════════════════════════════════════════════════════════════ */}
        <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm border border-gray-200/80">
          <h3 className="text-base font-extrabold text-slate-900 mb-1">
            Frequently Bought Together (B2B Trade Bundle)
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Combine items to save on AfCFTA cross-border freight & logistics fees.
          </p>

          <div className="flex flex-col lg:flex-row items-center gap-6">
            <div className="flex flex-wrap items-center justify-center gap-4 flex-1">
              {/* Product 1 (Current) */}
              <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 w-56">
                <div className="relative h-14 w-14 rounded-lg bg-white overflow-hidden border border-gray-100 flex-shrink-0">
                  <Image src={product.mainImage} alt={product.title} fill className="object-contain p-2" unoptimized />
                </div>
                <div className="min-w-0">
                  <span className="rounded bg-[#15803d] px-1.5 py-0.5 text-[9px] font-bold text-white">Selected</span>
                  <p className="text-xs font-bold text-slate-900 truncate mt-1">{product.title}</p>
                  <p className="text-xs font-extrabold text-[#15803d]">{product.price}</p>
                </div>
              </div>

              <span className="text-xl font-black text-slate-400">+</span>

              {/* Product 2 */}
              <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50/50 p-3 w-56">
                <div className="relative h-14 w-14 rounded-lg bg-white overflow-hidden border border-gray-100 flex-shrink-0">
                  <Image src="/images/spices-bundle.png" alt="Berbere Spices" fill className="object-contain p-2" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">Organic Spice Blend</p>
                  <p className="text-[10px] text-slate-500">Ethiopia</p>
                  <p className="text-xs font-extrabold text-[#15803d]">ETB 450</p>
                </div>
              </div>

              <span className="text-xl font-black text-slate-400">+</span>

              {/* Product 3 */}
              <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50/50 p-3 w-56">
                <div className="relative h-14 w-14 rounded-lg bg-white overflow-hidden border border-gray-100 flex-shrink-0">
                  <Image src="/images/shea-butter.png" alt="Shea Butter" fill className="object-contain p-2" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">Raw Shea Butter</p>
                  <p className="text-[10px] text-slate-500">Ghana</p>
                  <p className="text-xs font-extrabold text-[#15803d]">ETB 950</p>
                </div>
              </div>
            </div>

            {/* Bundle Action */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 text-center lg:w-72">
              <p className="text-xs text-slate-600 font-semibold">Total Price for 3 Items:</p>
              <p className="text-xl font-black text-slate-900 mt-0.5">
                ETB {(product.numericPrice + 450 + 950).toLocaleString()}
              </p>
              <span className="inline-block rounded-md bg-amber-200 px-2 py-0.5 text-[10px] font-extrabold text-amber-900 mt-1">
                Save ETB 350 on Freight
              </span>
              <button
                type="button"
                onClick={handleAddToCart}
                className="mt-3 w-full rounded-lg bg-[#15803d] py-2.5 text-xs font-bold text-white shadow transition hover:bg-[#166534]"
              >
                Add 3 Items to Cart →
              </button>
            </div>
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════
            RELATED & RECOMMENDED PRODUCTS
           ════════════════════════════════════════════════════════════ */}
        <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm border border-gray-200/80">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Related Products from African Suppliers
              </h3>
              <p className="text-xs text-slate-500">Based on buyers who viewed this item</p>
            </div>
            <Link href="/marketplace/africa" className="text-xs font-bold text-[#15803d] hover:underline">
              View All Marketplace Products →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              {
                id: "deal-2",
                title: "Cocoa Beans Grade A",
                country: "Ghana",
                code: "gh",
                price: "ETB 125 / kg",
                rating: 4.8,
                image: "/images/cocoa-beans.png",
              },
              {
                id: "feat-4",
                title: "Moroccan Leather Bag",
                country: "Morocco",
                code: "ma",
                price: "ETB 2,600",
                rating: 4.9,
                image: "/images/leather-bag.png",
              },
              {
                id: "feat-6",
                title: "Raw Cashew Nuts W320",
                country: "Côte d'Ivoire",
                code: "ci",
                price: "ETB 780 / kg",
                rating: 4.8,
                image: "/images/cashew-nuts.png",
              },
              {
                id: "feat-8",
                title: "Solar Irrigation Pump",
                country: "Kenya",
                code: "ke",
                price: "ETB 45,000",
                rating: 4.9,
                image: "/images/solar-water-pump.png",
              },
            ].map((item) => (
              <Link
                key={item.id}
                href={`/marketplace/africa/product/${item.id}`}
                className="group rounded-xl border border-gray-100 bg-white p-3 shadow-sm hover:shadow-md transition"
              >
                <div className="relative aspect-square w-full rounded-lg bg-gray-50 overflow-hidden mb-2">
                  <Image src={item.image} alt={item.title} fill className="object-contain p-3 transition-transform group-hover:scale-105" unoptimized />
                </div>
                <p className="text-xs font-bold text-slate-900 truncate group-hover:text-[#15803d]">{item.title}</p>
                <p className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1">
                  {item.country}
                </p>
                <p className="text-xs font-extrabold text-[#15803d] mt-1">{item.price}</p>
                <div className="flex items-center gap-1 text-[10px] text-amber-500 mt-1">
                  <Star className="h-3 w-3 fill-amber-400" />
                  <span className="font-bold text-slate-700">{item.rating}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>

      </div>

      <MarketplaceFooter />

      {/* ════════════════════════════════════════════════════════════
          REQUEST FOR QUOTE (RFQ) MODAL
         ════════════════════════════════════════════════════════════ */}
      {rfqModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setRfqModalOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-[#15803d]" /> Pan-African RFQ Quote Request
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Send formal quotation inquiry to <strong>{product.supplier.name}</strong>
            </p>

            <form onSubmit={handleRfqSubmit} className="mt-4 space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-700">Product</label>
                <input
                  type="text"
                  readOnly
                  tabIndex={-1}
                  value={product.title}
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
      {chatOpen && (
        <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white shadow-2xl border-l border-gray-200 flex flex-col animate-in slide-in-from-right">
          <div className="flex items-center justify-between border-b border-gray-200 bg-[#062c16] p-4 text-white">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{product.supplier.logo}</span>
              <div>
                <p className="text-xs font-bold leading-tight">{product.supplier.name}</p>
                <p className="text-[10px] text-emerald-300">Online • Verified AfCFTA Supplier</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setChatOpen(false)}
              className="text-white/80 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
            {chatMessages.map((msg, i) => (
              <div key={i} className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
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

          <div className="border-t border-gray-200 p-3 bg-white flex items-center gap-2">
            <input
              type="text"
              placeholder="Ask supplier about shipping..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
              className="flex-1 rounded-full border border-gray-300 px-4 py-2 text-xs focus:border-[#15803d] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSendMessage}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#15803d] text-white"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
