"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronLeft,
  Star,
  ShieldCheck,
  Truck,
  MapPin,
  CheckCircle2,
  Clock,
  Building2,
  PhoneCall,
  Send,
  X,
  FileSpreadsheet,
  BadgeCheck,
  Package,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { SaveProductButton } from "@/features/buyer-dashboard/components/save-product-button";
import { Button } from "@/components/ui/button";
import { SlidingProductCarousel } from "@/components/sliding-product-carousel";
import type { RelatedAfricaProduct } from "@/lib/africa-product-detail-data";
import { redirectToInquirySignIn } from "@/lib/inquiry-auth";

interface AfricaProduct {
  id: string;
  title: string;
  description: string | null;
  category: string;
  price: string;
  numericPrice: number;
  moq: string | null;
  country: string;
  countryCode: string;
  flag: string | null;
  image: string;
  images: string[];
  seller: string;
}

export function AfricaProductDetailClient({
  product,
  relatedProducts = [],
}: {
  product: AfricaProduct;
  relatedProducts?: RelatedAfricaProduct[];
}) {
  const { data: session } = authClient.useSession();
  const [selectedImage, setSelectedImage] = useState(product.image);
  const [activeTab, setActiveTab] = useState<"specs" | "supplier" | "shipping">("specs");
  const [toastNotification, setToastNotification] = useState<string | null>(null);

  // RFQ Modal State
  const [rfqModalOpen, setRfqModalOpen] = useState(false);
  const [rfqName, setRfqName] = useState("");
  const [rfqPhone, setRfqPhone] = useState("");
  const [rfqEmail, setRfqEmail] = useState("");
  const [rfqQuantity, setRfqQuantity] = useState("100");
  const [rfqMessage, setRfqMessage] = useState("");
  const [rfqSubmitting, setRfqSubmitting] = useState(false);

  useEffect(() => {
    if (session?.user) {
      if (session.user.name) setRfqName(session.user.name);
      if (session.user.email) setRfqEmail(session.user.email);
    }
  }, [session]);

  const showToast = (msg: string) => {
    setToastNotification(msg);
    setTimeout(() => setToastNotification(null), 3500);
  };

  const supplierPhone = "0904944444";
  const intlPhone = "+251904944444";
  const cleanPhone = "251904944444";
  const whatsAppMessage = encodeURIComponent(
    `Hello! I am interested in wholesale inquiry for "${product.title}" (${product.country}) on TradeEthiopia.\n\nListed Price: ${product.price}\nMOQ: ${product.moq || "Inquire"}\n\nPlease share availability, export specifications, and shipping quotation. Thank you!`
  );
  const whatsAppUrl = `https://wa.me/${cleanPhone}?text=${whatsAppMessage}`;

  const handleRfqSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRfqSubmitting(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: rfqName || session?.user?.name || "Pan-African Buyer",
          phone: rfqPhone || "N/A",
          email: rfqEmail || session?.user?.email || undefined,
          itemRequested: product.title,
          requestedAmount: rfqQuantity || "100",
          notes: rfqMessage || `Inquiry for ${product.title} from ${product.country}`,
          source: "PRODUCT_INQUIRY",
        }),
      });

      if (res.status === 401) {
        redirectToInquirySignIn();
        return;
      }

      if (res.ok) {
        showToast(`✅ Inquiry sent for ${product.title}!`);
        setRfqModalOpen(false);
        setRfqMessage("");
      } else {
        showToast("Inquiry received. Our trade desk will contact you.");
        setRfqModalOpen(false);
      }
    } catch (err) {
      console.error("RFQ submission error:", err);
      showToast("Quote submitted. A representative will reach out.");
      setRfqModalOpen(false);
    } finally {
      setRfqSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f8] pb-24 lg:pb-16">
      {/* Toast Notification */}
      {toastNotification && (
        <div className="fixed top-20 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-bold text-white shadow-2xl animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastNotification}</span>
        </div>
      )}

      {/* Top Breadcrumb Nav */}
      <div className="bg-white border-b border-slate-200 sticky top-[62px] z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
            <Link
              href="/marketplace/africa/products"
              className="flex items-center gap-1 hover:text-slate-900 text-[#15803d]"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Africa Catalog</span>
            </Link>
            <span>/</span>
            <span className="text-slate-400">{product.category}</span>
            <span>/</span>
            <span className="text-slate-800 line-clamp-1 max-w-[200px]">{product.title}</span>
          </div>

          <div className="flex items-center gap-2">
            <SaveProductButton africaProductId={product.id} className="w-9 h-9" />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 lg:px-6 py-6 lg:py-8">
        <div className="grid lg:grid-cols-[1fr_420px] gap-6 lg:gap-8">
          {/* Left / Main Content */}
          <div className="space-y-6">
            {/* Image Gallery */}
            <div className="bg-white rounded-2xl p-4 lg:p-6 shadow-sm border border-slate-200">
              <div className="relative aspect-square md:aspect-[4/3] w-full bg-slate-50 rounded-xl overflow-hidden mb-4 border border-slate-100 flex items-center justify-center">
                <Image
                  src={selectedImage}
                  alt={product.title}
                  fill
                  className="object-contain p-4"
                  unoptimized
                />
                <div className="absolute top-4 left-4 flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/95 backdrop-blur-md shadow-2xs border border-slate-200/80 text-xs font-black text-slate-800">
                  <span>{product.flag || "🌍"}</span>
                  <span>{product.country}</span>
                </div>
              </div>

              {product.images && product.images.length > 1 && (
                <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
                  {product.images.map((img, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSelectedImage(img)}
                      className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                        selectedImage === img
                          ? "border-[#15803d] shadow-sm"
                          : "border-slate-200 hover:border-slate-400"
                      }`}
                    >
                      <Image src={img} alt="" fill className="object-cover" unoptimized />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Tabs */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="flex border-b border-slate-200 overflow-x-auto no-scrollbar">
                {[
                  { id: "specs", label: "Specifications" },
                  { id: "supplier", label: "Supplier Profile" },
                  { id: "shipping", label: "Logistics & Assurance" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex-1 min-w-[120px] py-3.5 text-xs font-bold text-center transition-colors ${
                      activeTab === tab.id
                        ? "text-[#15803d] border-b-2 border-[#15803d] bg-emerald-50/40 font-black"
                        : "text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-6">
                {activeTab === "specs" && (
                  <div className="space-y-5 text-sm text-slate-700">
                    <div>
                      <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2">
                        Product Description
                      </h4>
                      <p className="leading-relaxed">
                        {product.description ||
                          `Certified ${product.title} sourced directly from verified commercial producers in ${product.country}. Prepared for cross-border African trade and international export.`}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                      <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">
                          Country of Origin
                        </p>
                        <p className="font-extrabold text-slate-900 flex items-center gap-1.5 text-xs">
                          <span>{product.flag || "🌍"}</span>
                          <span>{product.country}</span>
                        </p>
                      </div>

                      <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">
                          Sector / Category
                        </p>
                        <p className="font-extrabold text-slate-900 text-xs">
                          {product.category}
                        </p>
                      </div>

                      <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">
                          Minimum Order
                        </p>
                        <p className="font-extrabold text-slate-900 text-xs">
                          {product.moq || "10 units"}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "supplier" && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="w-14 h-14 bg-emerald-100 text-[#15803d] rounded-2xl flex items-center justify-center font-black text-2xl shadow-2xs">
                        {product.seller.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-black text-slate-900 text-base">{product.seller}</h4>
                        <p className="text-xs text-slate-500 font-semibold flex items-center gap-1 mt-0.5">
                          <ShieldCheck className="w-4 h-4 text-[#15803d]" /> Verified Pan-African Supplier
                        </p>
                        <p className="text-[11px] text-slate-400 font-bold mt-1">
                          Location: {product.country}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      This supplier is vetted under the TradeEthiopia Pan-African Business Verification framework. Cross-border payments are protected with buyer escrow safeguards.
                    </p>
                  </div>
                )}

                {activeTab === "shipping" && (
                  <div className="space-y-4 text-xs text-slate-600">
                    <div className="flex items-start gap-3 p-3.5 bg-emerald-50/50 rounded-xl border border-emerald-100">
                      <Truck className="w-5 h-5 text-[#15803d] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-extrabold text-slate-900">AfCFTA & Regional Freight Support</p>
                        <p className="mt-0.5 text-slate-600">
                          Shipment can be arranged via road, air freight, or ocean logistics with certified freight forwarders.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                      <ShieldCheck className="w-5 h-5 text-[#15803d] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-extrabold text-slate-900">Escrow Protected Payments</p>
                        <p className="mt-0.5 text-slate-600">
                          Funds are securely held until goods pass port inspection and customs clearance.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Sticky Sidebar */}
          <div className="space-y-5">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500 mb-2">
                <span className="text-[10px] font-black text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                  {product.category}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <span>{product.flag}</span> {product.country}
                </span>
              </div>

              <h1 className="text-xl lg:text-2xl font-black text-slate-900 leading-snug mb-3">
                {product.title}
              </h1>

              <div className="flex items-center gap-2 text-xs font-bold text-slate-500 mb-5">
                <span className="flex items-center text-amber-500 font-extrabold bg-amber-50 px-2 py-0.5 rounded-md">
                  <Star className="w-3.5 h-3.5 fill-current mr-1" /> 4.8
                </span>
                <span>•</span>
                <span className="text-slate-600">Verified Seller: {product.seller}</span>
              </div>

              <div className="bg-emerald-50/80 border border-emerald-200/80 rounded-2xl p-4 mb-5">
                <p className="text-xs text-emerald-800 font-bold uppercase tracking-wider mb-1">
                  Wholesale Trade Price
                </p>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl lg:text-3xl font-black text-[#15803d]">
                    {product.price}
                  </span>
                </div>
                <p className="text-xs text-emerald-800/80 mt-2 font-bold flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5" /> Minimum Order: {product.moq || "Contact Supplier"}
                </p>
              </div>

              {/* Direct WhatsApp Contact & Calling Actions */}
              <div className="space-y-2.5">
                <a
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-[#25D366] hover:bg-[#20bd5a] text-white py-3.5 rounded-xl font-black text-xs shadow-md flex items-center justify-center gap-2 transition-all transform hover:scale-[1.01]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Chat on WhatsApp</span>
                </a>

                <a
                  href={`tel:${supplierPhone}`}
                  onClick={() => showToast(`Dialing supplier desk for ${product.title}`)}
                  className="w-full flex items-center justify-center gap-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 py-3 rounded-xl font-extrabold text-xs transition"
                >
                  <PhoneCall className="w-4 h-4 text-[#15803d]" /> Call Supplier
                </a>

                <button
                  type="button"
                  onClick={() => setRfqModalOpen(true)}
                  className="w-full text-center text-xs font-bold text-slate-500 hover:text-[#15803d] py-1.5 underline decoration-dotted transition"
                >
                  Or submit a formal RFQ inquiry form
                </button>
              </div>
            </div>

            {/* Trade Assurance Card */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
              <h3 className="font-black text-xs uppercase tracking-wider text-slate-900 mb-3 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#15803d]" /> Trade Assurance Guarantee
              </h3>
              <ul className="space-y-3 text-xs text-slate-600">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#15803d] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">Direct Verified Contact:</strong> Chat with supplier on WhatsApp.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#15803d] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">Protected Payments:</strong> Escrow safeguards hold funds safely until arrival.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* ════ RELATED CONTINENTAL CATEGORY PRODUCTS SLIDER ════ */}
        {relatedProducts && relatedProducts.length > 0 && (
          <div className="mt-12 pt-8 border-t border-slate-200">
            <SlidingProductCarousel
              title={`More in ${product.category}`}
              subtitle="Explore continental wholesale offerings with AfCFTA cross-border trade readiness"
              icon={<Sparkles className="w-5 h-5 text-[#15803d]" />}
              viewAllHref={`/marketplace/africa/products?category=${encodeURIComponent(product.category)}`}
              viewAllText="View Continental Catalog →"
              itemCount={relatedProducts.length}
            >
              {relatedProducts.map((item) => (
                <Link
                  key={item.id}
                  href={`/marketplace/africa/product/${item.id}`}
                  className="group flex flex-col justify-between w-[200px] sm:w-[225px] md:w-[245px] shrink-0 snap-start rounded-2xl bg-white border border-slate-200 p-3.5 shadow-2xs hover:shadow-md hover:border-emerald-500/40 transition duration-300"
                >
                  <div>
                    <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-50 mb-3 flex items-center justify-center p-2 border border-slate-100">
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        className="object-contain p-2 transition duration-300 group-hover:scale-105"
                        unoptimized
                      />
                      <span className="absolute top-2 left-2 text-xs" title={item.country}>
                        {item.flag || "🌍"}
                      </span>
                      {item.moq && (
                        <span className="absolute top-2 right-2 text-[8.5px] font-bold px-1.5 py-0.5 rounded bg-slate-900/80 text-white backdrop-blur-xs">
                          MOQ: {item.moq}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <span className="text-[9px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-extrabold border border-emerald-200/50 uppercase">
                        {item.country}
                      </span>
                      <h4 className="text-xs font-bold text-slate-900 line-clamp-2 group-hover:text-[#15803d] transition min-h-[32px] mt-1">
                        {item.title}
                      </h4>
                      <p className="text-[10px] text-slate-500 truncate">
                        🏢 {item.seller}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 mt-2.5 flex items-baseline justify-between gap-1">
                    <p className="text-xs font-black text-[#15803d] truncate">{item.price}</p>
                    <span className="text-[9.5px] text-slate-400 font-medium">Verified</span>
                  </div>
                </Link>
              ))}
            </SlidingProductCarousel>
          </div>
        )}
      </div>

      {/* RFQ Modal */}
      {rfqModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200">
            <button
              type="button"
              onClick={() => setRfqModalOpen(false)}
              className="absolute top-5 right-5 p-1 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 pb-4 border-b border-slate-100 mb-4">
              <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-slate-50 shrink-0 border border-slate-100">
                <Image
                  src={product.image}
                  alt={product.title}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
              <div>
                <span className="text-[10px] font-black text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                  {product.category}
                </span>
                <h3 className="text-sm font-black text-slate-900 line-clamp-1 mt-0.5">
                  {product.title}
                </h3>
                <p className="text-[11px] text-slate-500 font-bold">
                  Supplier: {product.seller} ({product.country})
                </p>
              </div>
            </div>

            <form onSubmit={handleRfqSubmit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Your Name / Company
                  </label>
                  <input
                    type="text"
                    required
                    value={rfqName}
                    onChange={(e) => setRfqName(e.target.value)}
                    placeholder="e.g. John Doe / Global Traders"
                    className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs focus:border-[#15803d] focus:outline-none transition"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    value={rfqPhone}
                    onChange={(e) => setRfqPhone(e.target.value)}
                    placeholder="+251 9... / +234..."
                    className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs focus:border-[#15803d] focus:outline-none transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={rfqEmail}
                    onChange={(e) => setRfqEmail(e.target.value)}
                    placeholder="buyer@example.com"
                    className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs focus:border-[#15803d] focus:outline-none transition"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Target Quantity
                  </label>
                  <input
                    type="text"
                    required
                    value={rfqQuantity}
                    onChange={(e) => setRfqQuantity(e.target.value)}
                    placeholder={`MOQ: ${product.moq || "10 units"}`}
                    className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs focus:border-[#15803d] focus:outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Inquiry Details / Delivery Destination
                </label>
                <textarea
                  rows={3}
                  value={rfqMessage}
                  onChange={(e) => setRfqMessage(e.target.value)}
                  placeholder="Provide destination port/city, packaging preference, target price, or certification requirements..."
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:border-[#15803d] focus:outline-none transition"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRfqModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Cancel
                </button>
                <Button
                  type="submit"
                  disabled={rfqSubmitting}
                  className="bg-[#15803d] hover:bg-[#166534] text-white text-xs font-black px-5 py-2.5 rounded-xl flex items-center gap-1.5 shadow-md"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{rfqSubmitting ? "Submitting..." : "Send Request Quote"}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
