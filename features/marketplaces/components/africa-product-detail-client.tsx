"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Star,
  ShieldCheck,
  Truck,
  MapPin,
  CheckCircle2,
  Clock,
  Building2,
  PhoneCall,
} from "lucide-react";
import { SaveProductButton } from "@/features/buyer-dashboard/components/save-product-button";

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

export function AfricaProductDetailClient({ product }: { product: AfricaProduct }) {
  const [selectedImage, setSelectedImage] = useState(product.image);
  const [activeTab, setActiveTab] = useState<"specs" | "supplier" | "shipping" | "reviews">("specs");
  const [toastNotification, setToastNotification] = useState<string | null>(null);
  
  const showToast = (msg: string) => {
    setToastNotification(msg);
    setTimeout(() => setToastNotification(null), 3500);
  };

  return (
    <div className="min-h-screen bg-[#f4f6f8] pb-24 lg:pb-12">
      {toastNotification && (
        <div className="fixed top-20 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-bold text-white shadow-2xl animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastNotification}</span>
        </div>
      )}

      {/* Top Nav */}
      <div className="bg-white border-b border-slate-200 sticky top-[62px] z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/marketplace/africa" className="flex items-center gap-1 text-slate-500 hover:text-slate-900">
            <ChevronLeft className="w-5 h-5" />
            <span className="text-xs font-bold">Back to Marketplace</span>
          </Link>
          <SaveProductButton africaProductId={product.id} className="w-9 h-9" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 lg:px-6 py-6 lg:py-8">
        <div className="grid lg:grid-cols-[1fr_400px] gap-6 lg:gap-8">
          
          {/* Main Content */}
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
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
                {product.images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedImage(img)}
                    className={`relative w-20 h-20 rounded-lg overflow-hidden border-2 shrink-0 ${
                      selectedImage === img ? "border-[#15803d]" : "border-slate-200"
                    }`}
                  >
                    <Image src={img} alt="" fill className="object-cover" unoptimized />
                  </button>
                ))}
              </div>
            </div>

            {/* Product Info Tabs */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="flex border-b border-slate-200 overflow-x-auto no-scrollbar">
                {["specs", "supplier", "shipping", "reviews"].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab as any)}
                    className={`flex-1 min-w-[100px] py-4 text-xs font-bold text-center capitalize transition-colors ${
                      activeTab === tab 
                        ? "text-[#15803d] border-b-2 border-[#15803d] bg-emerald-50/50" 
                        : "text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <div className="p-6">
                {activeTab === "specs" && (
                  <div className="space-y-4 text-sm text-slate-700">
                    <p>{product.description || "No description provided."}</p>
                    <div className="grid grid-cols-2 gap-4 mt-4">
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                        <p className="text-xs text-slate-500 mb-1">Country of Origin</p>
                        <p className="font-bold text-slate-900 flex items-center gap-1">
                          {product.flag} {product.country}
                        </p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                        <p className="text-xs text-slate-500 mb-1">Category</p>
                        <p className="font-bold text-slate-900">{product.category}</p>
                      </div>
                    </div>
                  </div>
                )}
                {activeTab === "supplier" && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-emerald-100 text-[#15803d] rounded-xl flex items-center justify-center font-bold text-xl">
                        {product.seller.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-base">{product.seller}</h4>
                        <p className="text-xs text-slate-500 flex items-center gap-1">
                          <ShieldCheck className="w-4 h-4 text-[#15803d]" /> Verified Supplier
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                {/* Fallbacks for other tabs */}
                {(activeTab === "shipping" || activeTab === "reviews") && (
                  <p className="text-sm text-slate-500 text-center py-8">More details coming soon.</p>
                )}
              </div>
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 leading-tight mb-2">
                {product.title}
              </h1>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-4">
                <span className="flex items-center text-amber-500 font-bold bg-amber-50 px-2 py-0.5 rounded-md">
                  <Star className="w-3.5 h-3.5 fill-current mr-1" /> 4.8
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  {product.flag} {product.country} Origin
                </span>
              </div>
              
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 mb-6">
                <p className="text-sm text-emerald-800 font-medium mb-1">Trade Price</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-[#15803d]">ETB {product.price}</span>
                </div>
                <p className="text-xs text-emerald-700/70 mt-2 font-medium">MOQ: {product.moq || "Contact Supplier"}</p>
              </div>

              <a 
                href="tel:+251911000000"
                onClick={() => showToast(`Dialing supplier for ${product.title}`)}
                className="w-full flex items-center justify-center gap-2 bg-[#15803d] text-white hover:bg-[#166534] py-3.5 rounded-xl font-extrabold text-sm shadow-md transition-colors"
              >
                <PhoneCall className="w-5 h-5" /> Call Supplier
              </a>
            </div>
            
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200">
              <h3 className="font-bold text-sm text-slate-900 mb-4">Trade Assurance</h3>
              <ul className="space-y-3">
                <li className="flex items-start gap-3 text-xs text-slate-600">
                  <ShieldCheck className="w-4 h-4 text-[#15803d] shrink-0 mt-0.5" />
                  <span><strong className="text-slate-900">Secure Payments.</strong> Your payment is held in escrow until delivery is confirmed.</span>
                </li>
                <li className="flex items-start gap-3 text-xs text-slate-600">
                  <Truck className="w-4 h-4 text-[#15803d] shrink-0 mt-0.5" />
                  <span><strong className="text-slate-900">Verified Logistics.</strong> Access our network of pan-African freight forwarders.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
