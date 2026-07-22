"use client";

import React, { useState, use } from "react";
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
  CheckCircle2,
  Heart,
  ShoppingCart,
  MessageCircle,
  ArrowLeft,
  ChevronRight,
  Plus,
  Minus,
  Share2,
  Send,
  X,
  FileText,
  Boxes,
  Award,
  Clock,
  BadgeCheck,
} from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";

interface B2BProductDetail {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  country: string;
  price: string;
  moq: string;
  leadTime: string;
  port: string;
  paymentTerms: string;
  badge: string;
  badgeColor: string;
  mainImage: string;
  gallery: string[];
  tierPricing: Array<{ quantity: string; price: string }>;
  specs: Record<string, string>;
  supplier: {
    name: string;
    verified: boolean;
    years: number;
    businessType: string;
    responseRate: string;
    location: string;
    certifications: string[];
  };
  description: string;
}

const b2bDatabase: Record<string, B2BProductDetail> = {
  "b2b-1": {
    id: "b2b-1",
    title: "Agricultural Tractor 100HP",
    subtitle: "Heavy Duty 4WD Diesel Tractor with Attachments",
    category: "Machinery & Equipment",
    country: "China",
    price: "USD 18,500 / Unit",
    moq: "1 Unit",
    leadTime: "15 - 25 Days",
    port: "Qingdao / Shanghai",
    paymentTerms: "L/C, T/T, Escrow",
    badge: "Hot Deal",
    badgeColor: "bg-emerald-700 text-white",
    mainImage: "/images/tractor-100hp.png",
    gallery: ["/images/tractor-100hp.png", "/images/rice-milling-machine.png", "/images/solar-water-pump.png"],
    tierPricing: [
      { quantity: "1 - 5 Units", price: "USD 18,500" },
      { quantity: "6 - 20 Units", price: "USD 17,400" },
      { quantity: "21+ Units", price: "USD 16,200" },
    ],
    specs: {
      "Engine Power": "100 HP (73.5 kW)",
      "Drive Type": "4WD Four-Wheel Drive",
      "Fuel Type": "Diesel",
      "Transmission": "12F + 12R Shuttle Shift",
      "Hydraulic Output": "Dual Remote Valves",
      "PTO Speed": "540 / 1000 RPM",
      "Warranty": "2 Years / 2000 Hours",
    },
    supplier: {
      name: "Weifang Heavy Industry Co., Ltd.",
      verified: true,
      years: 8,
      businessType: "Manufacturer & Exporter",
      responseRate: "98.5%",
      location: "Shandong, China",
      certifications: ["ISO 9001", "CE Certified", "SGS Inspected"],
    },
    description:
      "Engineered for heavy-duty commercial farming, soil preparation, and multi-crop cultivation. Features high fuel efficiency, reinforced cabin, and universal PTO attachment compatibility.",
  },
  "b2b-2": {
    id: "b2b-2",
    title: "Solar Panel 550W Monocrystalline",
    subtitle: "High Efficiency Half-Cut Cell Photovoltaic Module",
    category: "Electronics & Electricals",
    country: "Germany",
    price: "USD 210 / Piece",
    moq: "100 Pieces",
    leadTime: "7 - 14 Days",
    port: "Hamburg / Rotterdam",
    paymentTerms: "T/T, L/C",
    badge: "Top Seller",
    badgeColor: "bg-emerald-600 text-white",
    mainImage: "/images/solar-water-pump.png",
    gallery: ["/images/solar-water-pump.png", "/images/tractor-100hp.png"],
    tierPricing: [
      { quantity: "100 - 499 Pieces", price: "USD 210" },
      { quantity: "500 - 1,999 Pieces", price: "USD 195" },
      { quantity: "2,000+ Pieces", price: "USD 180" },
    ],
    specs: {
      "Maximum Power (Pmax)": "550W",
      "Module Efficiency": "21.3%",
      "Cell Type": "Monocrystalline PERC",
      "Dimensions": "2278 x 1134 x 35 mm",
      "Frame": "Anodized Aluminum Alloy",
      "Warranty": "25-Year Linear Power Output",
    },
    supplier: {
      name: "SonnenPower Solar Systems GmbH",
      verified: true,
      years: 12,
      businessType: "Manufacturer",
      responseRate: "99.1%",
      location: "Bavaria, Germany",
      certifications: ["TÜV Rheinland", "IEC 61215", "ISO 14001"],
    },
    description:
      "Tier-1 commercial grade solar panel modules designed for industrial rooftops, solar farms, and off-grid agricultural pumping systems.",
  },
};

export default function B2BProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const productId = resolvedParams.id;
  const product = b2bDatabase[productId] || b2bDatabase["b2b-1"];

  const [selectedImage, setSelectedImage] = useState(product.mainImage);
  const [rfqModalOpen, setRfqModalOpen] = useState(false);
  const [rfqQuantity, setRfqQuantity] = useState("100");
  const [rfqNotes, setRfqNotes] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleRfqSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => {
      setRfqModalOpen(false);
      setSubmitted(false);
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0b0f17] dark:text-slate-100 pb-20">
      
      {/* Top Header Navigation */}
      <div className="bg-white dark:bg-[#111622] border-b border-slate-200 dark:border-slate-800 py-3">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Marketplaces", href: "/marketplace/local" },
              { label: "B2B Trade", href: "/marketplace/b2b" },
              { label: product.title },
            ]}
          />
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">

        {/* Back Link */}
        <Link
          href="/marketplace/b2b"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to B2B Marketplace
        </Link>

        {/* Top Product Detail Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left: Product Images */}
          <div className="lg:col-span-6 space-y-4">
            <div className="relative w-full aspect-4/3 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-md overflow-hidden">
              <Image src={selectedImage} alt={product.title} fill className="object-cover" priority />
              <span className={`absolute top-4 left-4 px-3 py-1 rounded-lg text-xs font-extrabold ${product.badgeColor}`}>
                {product.badge}
              </span>
            </div>

            {/* Thumbnails */}
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {product.gallery.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  className={`relative h-20 w-20 rounded-xl bg-white dark:bg-slate-900 border overflow-hidden flex-shrink-0 transition ${
                    selectedImage === img
                      ? "ring-2 ring-emerald-600 border-emerald-600"
                      : "border-slate-200 dark:border-slate-800 opacity-70 hover:opacity-100"
                  }`}
                >
                  <Image src={img} alt={`${product.title} ${idx}`} fill className="object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Right: Product Info & RFQ Action */}
          <div className="lg:col-span-6 space-y-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide">
                <span>{product.category}</span>
                <span>•</span>
                <span>{product.country}</span>
              </div>

              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                {product.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {product.subtitle}
              </p>
            </div>

            {/* Price Tier Table */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-3">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Wholesale Tier Pricing
              </div>

              <div className="grid grid-cols-3 gap-2">
                {product.tierPricing.map((tier, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-center">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      {tier.quantity}
                    </div>
                    <div className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400 mt-0.5">
                      {tier.price}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Commercial Parameters */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Min Order Quantity</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{product.moq}</span>
              </div>

              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Estimated Lead Time</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{product.leadTime}</span>
              </div>

              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Port of Loading</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{product.port}</span>
              </div>

              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Payment Terms</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{product.paymentTerms}</span>
              </div>
            </div>

            {/* Verified Supplier Info Card */}
            <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                    {product.supplier.name}
                  </span>
                  <CheckCircle2 className="h-4 w-4 text-blue-500 flex-shrink-0" />
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white font-bold text-[10px]">
                  Verified Supplier
                </span>
              </div>

              <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
                <span>{product.supplier.businessType}</span>
                <span>•</span>
                <span>{product.supplier.years} Yrs Verified</span>
                <span>•</span>
                <span>Response Rate: {product.supplier.responseRate}</span>
              </div>
            </div>

            {/* Primary Action Buttons */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRfqModalOpen(true)}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 transition-all"
              >
                <Send className="h-4 w-4" /> Request for Quotation (RFQ)
              </button>

              <Link
                href="/onboarding/international-b2b"
                className="flex items-center justify-center gap-2 py-3 px-5 rounded-xl border-2 border-slate-300 dark:border-slate-700 font-bold text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
              >
                <Building2 className="h-4 w-4" /> Supplier Profile
              </Link>
            </div>

          </div>
        </div>

        {/* Specifications & Description Tabs */}
        <section className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Technical Specifications & Details
          </h2>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {product.description}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {Object.entries(product.specs).map(([key, val]) => (
              <div key={key} className="flex justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs">
                <span className="text-slate-500 font-medium">{key}</span>
                <span className="font-bold text-slate-900 dark:text-white">{val}</span>
              </div>
            ))}
          </div>
        </section>

      </main>

      {/* RFQ Modal */}
      {rfqModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <button
              type="button"
              onClick={() => setRfqModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="h-5 w-5" />
            </button>

            {submitted ? (
              <div className="py-8 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Quotation Request Sent!
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {product.supplier.name} has received your inquiry.
                </p>
              </div>
            ) : (
              <form onSubmit={handleRfqSubmit} className="space-y-4">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                    Direct Supplier RFQ
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-1">
                    {product.title}
                  </h3>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Required Quantity
                    </label>
                    <input
                      type="text"
                      value={rfqQuantity}
                      onChange={(e) => setRfqQuantity(e.target.value)}
                      placeholder="e.g. 5 units"
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Target Destination Port / Notes
                    </label>
                    <textarea
                      rows={3}
                      value={rfqNotes}
                      onChange={(e) => setRfqNotes(e.target.value)}
                      placeholder="Specify port of destination, custom specs, timeline..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-all"
                >
                  <Send className="h-4 w-4" /> Send Request for Quote
                </button>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
